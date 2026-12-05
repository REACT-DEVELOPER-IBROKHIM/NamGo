import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type { Hotel, RestaurantSummary } from "@namgo/shared";
import type { HTTPException } from "hono/http-exception";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";
import type { AskGuide } from "../src/guide.ts";
import type { DishDoc, EventDoc, TemplateDoc } from "../src/i18n.ts";
import { ensureIndexes } from "../src/indexes.ts";
import { loadCatalog } from "../src/planner/catalog.ts";
import { parseArrangeRequest, parseSharedTripRequest } from "../src/planner/validate.ts";
import type { SightDoc } from "../src/sights.ts";
import { dish, event, hotel, prefs, restaurant, sight } from "./fixtures/trip.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_trips");

const withoutModel = <T extends { model3d?: unknown }>({ model3d: _model, ...rest }: T) => rest;

/** A sight as main's sights API stores it: real dates rather than ISO strings */
const stored = (slug: string): SightDoc => ({
  ...withoutModel(sight(slug)),
  created_at: new Date("2026-12-05T10:00:00Z"),
  updated_at: new Date("2026-12-05T10:00:00Z"),
});
const sightDoc: SightDoc = {
  ...stored("s"),
  translations: { ru: { name: "Место s" } },
};
const eventDoc: EventDoc = {
  ...event("e"),
  translations: { ru: { title: "Событие e" } },
};
const dishDoc: DishDoc = {
  ...dish("d", { served_at: ["q"] }),
  translations: { ru: { name: "Блюдо" } },
};

beforeEach(async () => {
  for (const name of [
    "sights",
    "events",
    "dishes",
    "restaurants",
    "hotels",
    "trip_templates",
    "shared_trips",
  ]) {
    await db.collection(name).deleteMany({});
  }
  await db.collection<SightDoc>("sights").insertMany([sightDoc, stored("other")]);
  await db.collection<EventDoc>("events").insertOne(eventDoc);
  await db.collection<DishDoc>("dishes").insertOne(dishDoc);
  await db
    .collection<RestaurantSummary>("restaurants")
    .insertMany([
      restaurant("p"),
      restaurant("q", { location_precise: false }),
      restaurant("r", { location_precise: false }),
    ]);
  await db.collection<Hotel>("hotels").insertOne(hotel("h"));
});

after(() => client.close());

const request = {
  prefs: prefs(),
  picks: [
    { kind: "sight" as const, slug: "s" },
    { kind: "dish" as const, slug: "d" },
  ],
};

test("loadCatalog localizes the picked sight and keeps precise and serving restaurants", async () => {
  const catalog = await loadCatalog(db, request, "ru");
  assert.equal(catalog.sights.get("s")?.name, "Место s");
  assert.deepEqual([...catalog.sights.keys()], ["s"]);
  // The planner works with the sights API's own shape, so timestamps are ISO strings again
  assert.deepEqual(catalog.sights.get("s"), { ...sight("s"), name: "Место s" });
  assert.equal(catalog.events.get("e")?.title, "Событие e");
  assert.equal(catalog.dishes.get("d")?.name, "Блюдо");
  assert.deepEqual(
    catalog.restaurants.map((r) => r.slug),
    ["p", "q"],
  );
  assert.equal(catalog.hotel, null);
});

test("loadCatalog reads layout slugs and the hotel pick", async () => {
  const catalog = await loadCatalog(
    db,
    {
      prefs: prefs(),
      picks: [{ kind: "hotel", slug: "h" }],
      layout: [
        [
          { kind: "meal", meal: "lunch", at: "restaurant", slug: "r" },
          { kind: "meal", meal: "breakfast", at: "hotel", slug: "h" },
          { kind: "sight", slug: "other" },
        ],
      ],
    },
    "en",
  );
  assert.equal(catalog.hotel?.slug, "h");
  assert.deepEqual([...catalog.sights.keys()], ["other"]);
  assert.deepEqual(
    catalog.restaurants.map((r) => r.slug),
    ["p", "r"],
  );
});

test("loadCatalog leaves out sights that aren't active, like the sights API", async () => {
  // The shared type only allows "active", but stored data can say otherwise
  const hidden = { ...stored("hidden"), status: "draft" } as unknown as SightDoc;
  await db.collection<SightDoc>("sights").insertOne(hidden);
  const catalog = await loadCatalog(
    db,
    { prefs: prefs(), picks: [{ kind: "sight", slug: "hidden" }], layout: [[]] },
    "en",
  );
  assert.equal(catalog.sights.has("hidden"), false);
});

test("loadCatalog returns no sights when the collection is missing", async () => {
  await db.collection("sights").drop();
  const catalog = await loadCatalog(db, request, "en");
  assert.equal(catalog.sights.size, 0);
});

// Fixed clock: Saturday 5 December 2026, noon in Tashkent
const noGuide: AskGuide = async () => {
  throw new Error("not used");
};
const app = createApp(db, noGuide, () => new Date("2026-12-05T07:00:00Z"));

const post = (body: string, query = "") =>
  app.request(`/trips/arrange${query}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
const postJson = (body: unknown, query = "") => post(JSON.stringify(body), query);
const errorOf = async (res: Response) => ((await res.json()) as { error: string }).error;

test("POST /trips/arrange places a picked dish at lunch", async () => {
  await db.collection("dishes").deleteMany({});
  await db.collection<DishDoc>("dishes").insertOne({
    ...dish("plov", {
      served_by_cuisine: ["Uzbek"],
      price: { currency: "UZS", min: 30_000, max: 40_000 },
    }),
  });
  const res = await postJson(
    { prefs: prefs(), picks: [{ kind: "dish", slug: "plov" }], extra: 1 },
    "?lang=uz",
  );
  assert.equal(res.status, 200);
  const trip = (await res.json()) as {
    days: {
      stops: {
        kind: string;
        meal: string | null;
        dish: { slug: string } | null;
      }[];
    }[];
  };
  assert.equal(trip.days.length, 1);
  const lunch = trip.days[0].stops.find((s) => s.meal === "lunch");
  assert.equal(lunch?.dish?.slug, "plov");
});

test("POST /trips/arrange ignores unknown fields", async () => {
  const res = await postJson({
    prefs: { ...prefs(), colour: "red" },
    picks: [{ kind: "sight", slug: "s", note: "x" }],
    other: true,
  });
  assert.equal(res.status, 200);
});

const bad: [string, unknown, string][] = [
  ["days 8", { prefs: prefs({ days: 8 }), picks: [] }, "prefs.days"],
  ["people 0", { prefs: prefs({ people: 0 }), picks: [] }, "prefs.people"],
  ["pace", { prefs: { ...prefs(), pace: "fast" }, picks: [] }, "prefs.pace"],
  ["impossible date", { prefs: prefs({ startDate: "2026-02-30" }), picks: [] }, "prefs.startDate"],
  ["far date", { prefs: prefs({ startDate: "2028-12-05" }), picks: [] }, "prefs.startDate"],
  ["boolean", { prefs: { ...prefs(), withKids: "yes" }, picks: [] }, "prefs.withKids"],
  [
    "repeated interest",
    { prefs: prefs({ interests: ["food", "food"] }), picks: [] },
    "prefs.interests",
  ],
  [
    "41 picks",
    {
      prefs: prefs(),
      picks: Array.from({ length: 41 }, (_, i) => ({
        kind: "sight",
        slug: `s${i}`,
      })),
    },
    "picks",
  ],
  ["bad slug", { prefs: prefs(), picks: [{ kind: "hotel", slug: "../x" }] }, "picks[0].slug"],
  [
    "brunch",
    { prefs: prefs(), picks: [], layout: [[{ kind: "meal", meal: "brunch" }]] },
    "layout[0][0].meal",
  ],
  ["empty layout", { prefs: prefs(), picks: [], layout: [] }, "layout"],
  [
    "hotel lunch",
    {
      prefs: prefs(),
      picks: [],
      layout: [[{ kind: "meal", meal: "lunch", at: "hotel", slug: "h" }]],
    },
    "layout[0][0]",
  ],
  [
    "dish on sight",
    {
      prefs: prefs(),
      picks: [],
      layout: [[{ kind: "sight", slug: "s", dish: "d" }]],
    },
    "layout[0][0].dish",
  ],
  [
    "suggested false",
    {
      prefs: prefs(),
      picks: [],
      layout: [
        [
          {
            kind: "meal",
            meal: "lunch",
            at: "restaurant",
            slug: "r",
            suggested: false,
          },
        ],
      ],
    },
    "suggested",
  ],
  [
    "13 stops",
    {
      prefs: prefs(),
      picks: [],
      layout: [Array.from({ length: 13 }, () => ({ kind: "rest" }))],
    },
    "layout[0]",
  ],
  ["array body", [], "body"],
];
for (const [name, body, field] of bad) {
  test(`POST /trips/arrange rejects ${name}`, async () => {
    const res = await postJson(body);
    assert.equal(res.status, 400);
    assert.ok((await errorOf(res)).includes(field));
  });
}

test("POST /trips/arrange rejects a body that is not JSON", async () => {
  const res = await post("not json");
  assert.equal(res.status, 400);
  assert.equal(await errorOf(res), "body must be JSON");
});

test("POST /trips/arrange rejects a body over 32 KB", async () => {
  const res = await post(JSON.stringify({ prefs: prefs(), picks: [], pad: "x".repeat(40 * 1024) }));
  assert.equal(res.status, 413);
  assert.equal(await errorOf(res), "body must be at most 32 KB");
});

test("parseSharedTripRequest needs a layout and checks the hotel slug", async () => {
  const now = () => new Date("2026-12-05T07:00:00Z");
  const layout = [[{ kind: "rest" as const }]];
  assert.deepEqual(parseSharedTripRequest({ prefs: prefs(), layout, hotel: "h", x: 1 }, now), {
    prefs: prefs(),
    layout,
    hotel: "h",
  });
  const messageOf = async (body: unknown) => {
    try {
      parseSharedTripRequest(body, now);
    } catch (error) {
      return (
        (await (error as HTTPException).getResponse().json()) as {
          error: string;
        }
      ).error;
    }
    return "";
  };
  assert.match(await messageOf({ prefs: prefs() }), /layout/);
  assert.match(await messageOf({ prefs: prefs(), layout, hotel: "../" }), /hotel/);
  assert.equal(parseArrangeRequest({ prefs: prefs(), picks: [] }, now).layout, undefined);
});

test("GET /trips/templates returns localized templates in rank order", async () => {
  const template = (slug: string, rank: number): TemplateDoc => ({
    slug,
    title: `Title ${slug}`,
    description: `About ${slug}`,
    rank,
    festival: false,
    picks: [{ kind: "dish", slug: "d" }],
    prefs: { days: 1 },
  });
  await db.collection<TemplateDoc>("trip_templates").insertMany([
    { ...template("second", 2), translations: { uz: { title: "Ikkinchi" } } },
    { ...template("first", 1), translations: { uz: { title: "Birinchi" } } },
  ]);
  const res = await app.request("/trips/templates?lang=uz");
  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>[];
  assert.deepEqual(
    body.map((t) => [t.slug, t.title, t.description]),
    [
      ["first", "Birinchi", "About first"],
      ["second", "Ikkinchi", "About second"],
    ],
  );
  assert.ok(body.every((t) => !("_id" in t) && !("translations" in t)));
});

const sharedLayout = [
  [
    { kind: "sight" as const, slug: "s" },
    {
      kind: "meal" as const,
      meal: "lunch" as const,
      at: "restaurant" as const,
      slug: "q",
      dish: "d",
    },
  ],
];
const share = (body: unknown) =>
  app.request("/trips/shared", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("shared trips round-trip in the requested language", async () => {
  const res = await share({ prefs: prefs(), layout: sharedLayout });
  assert.equal(res.status, 201);
  const { id } = (await res.json()) as { id: string };
  const got = await app.request(`/trips/shared/${id}?lang=ru`);
  assert.equal(got.status, 200);
  const body = (await got.json()) as {
    id: string;
    prefs: unknown;
    trip: {
      layout: unknown;
      days: { stops: { dish: { name: string } | null }[] }[];
    };
  };
  assert.equal(body.id, id);
  assert.deepEqual(body.prefs, prefs());
  assert.deepEqual(body.trip.layout, sharedLayout);
  assert.ok(body.trip.days[0].stops.some((stop) => stop.dish?.name === "Блюдо"));
});

test("shared trip ids are 12 base62 characters and differ", async () => {
  const ids: string[] = [];
  for (let i = 0; i < 2; i++) {
    const res = await share({ prefs: prefs(), layout: sharedLayout });
    ids.push(((await res.json()) as { id: string }).id);
  }
  assert.match(ids[0], /^[0-9A-Za-z]{12}$/);
  assert.notEqual(ids[0], ids[1]);
});

test("shared trips store only the known fields", async () => {
  const res = await share({
    prefs: prefs(),
    layout: sharedLayout,
    hotel: "h",
    note: "secret",
  });
  const { id } = (await res.json()) as { id: string };
  const doc = await db.collection("shared_trips").findOne({ id });
  assert.deepEqual(Object.keys(doc ?? {}).sort(), [
    "_id",
    "createdAt",
    "hotel",
    "id",
    "layout",
    "prefs",
  ]);
  assert.ok(doc?.createdAt instanceof Date);
});

test("shared trips reject bad bodies", async () => {
  const res = await share({ prefs: prefs() });
  assert.equal(res.status, 400);
  const notJson = await app.request("/trips/shared", {
    method: "POST",
    body: "nope",
  });
  assert.equal(notJson.status, 400);
  const big = await share({
    prefs: prefs(),
    layout: sharedLayout,
    pad: "x".repeat(40 * 1024),
  });
  assert.equal(big.status, 413);
});

test("GET /trips/shared/:id returns 404 for unknown and malformed ids", async () => {
  const unknown = await app.request("/trips/shared/AAAAAAAAAAAA");
  assert.equal(unknown.status, 404);
  assert.ok(await errorOf(unknown));
  const wrong = await app.request("/trips/shared/short");
  assert.equal(wrong.status, 404);
  assert.ok(await errorOf(wrong));
});

test("ensureIndexes creates the expiry and unique indexes, and can run twice", async () => {
  await ensureIndexes(db);
  await ensureIndexes(db);
  const indexes = await db.collection("shared_trips").indexes();
  const expiry = indexes.find((index) => index.name === "createdAt_1");
  assert.equal(expiry?.expireAfterSeconds, 31536000);
  assert.equal(indexes.find((index) => index.name === "id_1")?.unique, true);
  for (const name of ["dishes", "trip_templates"]) {
    const slug = (await db.collection(name).indexes()).find((index) => index.name === "slug_1");
    assert.equal(slug?.unique, true);
  }
});
