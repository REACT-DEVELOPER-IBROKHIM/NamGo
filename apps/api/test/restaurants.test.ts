import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type { DayHours, OpeningHours, Restaurant, RestaurantList } from "@namgo/shared";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";
import type { AskGuide } from "../src/guide.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_restaurants");

// Wednesday 2026-12-09, 23:30 in Tashkent (UTC+5)
const wednesdayNight = new Date("2026-12-09T18:30:00Z");
const noGuide: AskGuide = async () => {
  throw new Error("not used");
};
const app = createApp(db, noGuide, () => wednesdayNight);

const everyDay = (hours: DayHours): OpeningHours => ({
  mon: hours,
  tue: hours,
  wed: hours,
  thu: hours,
  fri: hours,
  sat: hours,
  sun: hours,
});

// Open 24 hours, at the test centre point
const alpha: Restaurant = {
  slug: "alpha",
  name: "Istanbul Grill House",
  alt_names: ["Стамбул"],
  type: "restaurant",
  category: "Turkish restaurant",
  cuisines: ["Turkish", "Grill"],
  city: "Namangan",
  region: "Namangan Region",
  country: "Uzbekistan",
  address: "1 Test St, Namangan",
  plus_code: "2J5G+2W Namangan",
  location: { type: "Point", coordinates: [71.6683, 41.0007] },
  location_precise: true,
  contacts: { phone: "+998 55 500 08 00", website: null, menu: null },
  price: {
    currency: "UZS",
    per: "person",
    min: 200_000,
    max: 250_000,
    label: "200,000–250,000 UZS",
    source: "google",
  },
  services: ["dine_in", "takeaway", "delivery"],
  opening_hours: everyDay({ open: "00:00", close: "24:00" }),
  rating: {
    google: { score: 4.3, count: 146 },
    yandex: { score: 5, count: 1072 },
    average: 4.9,
    total_reviews: 1218,
  },
  images: [{ url: "https://example.com/alpha.jpg", source: "google" }],
  links: { google_maps: "https://example.com/alpha", yandex_maps: null },
  sources: ["google", "yandex"],
  scraped_at: "2026-12-04",
};

// Nothing known: no price, hours, rating, services or photos. 0.01 degrees (1113 m) north of alpha
const beta: Restaurant = {
  ...alpha,
  slug: "beta",
  name: "BETA (Old Town) Cafe",
  alt_names: [],
  type: "cafe",
  category: "Cafe",
  cuisines: [],
  location: { type: "Point", coordinates: [71.6683, 41.0107] },
  price: { ...alpha.price, min: null, max: null, label: null, source: null },
  services: [],
  opening_hours: null,
  rating: { google: null, yandex: null, average: null, total_reviews: 0 },
  images: [],
  sources: ["yandex"],
};

// Priced "under 50,000", closed at 23:30, about 15 km away
const gamma: Restaurant = {
  ...alpha,
  slug: "gamma",
  name: "Burger Point",
  alt_names: [],
  type: "fast_food",
  category: "Fast food restaurant",
  cuisines: ["Burgers", "Fast food"],
  city: "Yangiqo'rg'on",
  location: { type: "Point", coordinates: [71.82, 41.07] },
  price: { ...alpha.price, min: null, max: 50_000, label: "Under 50,000 UZS" },
  services: ["takeaway", "delivery"],
  opening_hours: everyDay({ open: "10:00", close: "22:00" }),
  rating: { google: { score: 4.2, count: 50 }, yandex: null, average: 4.2, total_reviews: 50 },
};

// Open past midnight except Sunday. Its pin is only the city-centre fallback, 59 m from alpha
const delta: Restaurant = {
  ...alpha,
  slug: "delta",
  name: "Choyxona Delta",
  alt_names: [],
  type: "tea_house",
  category: "Tea house",
  cuisines: ["Uzbek"],
  location: { type: "Point", coordinates: [71.669, 41.0007] },
  location_precise: false,
  price: { ...alpha.price, min: 30_000, max: 60_000, label: "30,000–60,000 UZS" },
  services: ["dine_in"],
  opening_hours: { ...everyDay({ open: "09:00", close: "03:00" }), sun: null },
  rating: { google: { score: 3, count: 3 }, yandex: null, average: 3, total_reviews: 3 },
};

beforeEach(async () => {
  await db.dropDatabase();
  await db.collection("restaurants").createIndex({ location: "2dsphere" });
  // Copies, because insertMany adds _id to the objects it is given
  await db.collection("restaurants").insertMany([alpha, beta, gamma, delta].map((r) => ({ ...r })));
});
after(() => client.close());

/** What the list and nearby search return */
function summary({ alt_names, links, category, ...rest }: Restaurant) {
  return rest;
}

async function list(query: string) {
  const res = await app.request(`/restaurants?${query}`);
  assert.equal(res.status, 200, query);
  return (await res.json()) as RestaurantList;
}

async function near(query: string) {
  const res = await app.request(`/restaurants/near?${query}`);
  assert.equal(res.status, 200, query);
  return (await res.json()) as { slug: string; distance_m: number }[];
}

const slugs = (items: { slug: string }[]) => items.map((item) => item.slug);

test("GET /restaurants returns summaries, most reviewed first, without database ids", async () => {
  const res = await app.request("/restaurants");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");
  assert.deepEqual(await res.json(), {
    data: [alpha, gamma, delta, beta].map(summary),
    meta: { page: 1, limit: 20, total: 4, pages: 1 },
  });
});

test("GET /restaurants filters", async () => {
  const cases: [query: string, expected: string[]][] = [
    ["q=istanbul", ["alpha"]],
    ["q=стамбул", ["alpha"]],
    ["q=(old", ["beta"]],
    ["q=.*", []],
    ["type=cafe,fast_food", ["beta", "gamma"]],
    ["cuisine=turkish", ["alpha"]],
    ["cuisine=Burgers,uzbek", ["delta", "gamma"]],
    ["cuisine=Turk", []],
    ["services=delivery", ["alpha", "gamma"]],
    ["services=delivery,dine_in", ["alpha"]],
    ["min_rating=4.5", ["alpha"]],
    ["min_reviews=50", ["alpha", "gamma"]],
    ["max_price=50000", ["gamma"]],
    ["max_price=60000", ["delta", "gamma"]],
    ["has_price=true", ["alpha", "delta", "gamma"]],
    ["has_photos=true", ["alpha", "delta", "gamma"]],
    ["type=restaurant,tea_house&min_reviews=10", ["alpha"]],
  ];
  for (const [query, expected] of cases) {
    assert.deepEqual(slugs((await list(query)).data).sort(), expected, query);
  }
});

test("GET /restaurants?open_now=true keeps places open now and leaves out unknown hours", async () => {
  // At 23:30 alpha is open all day and delta until 03:00. Gamma closed at 22:00, beta is unknown
  const res = await app.request("/restaurants?open_now=true");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), null);
  assert.deepEqual(await res.json(), {
    data: [alpha, delta].map(summary),
    meta: { page: 1, limit: 20, total: 2, pages: 1 },
  });

  assert.deepEqual(slugs((await list("open_now=true&type=tea_house")).data), ["delta"]);

  const second = await list("open_now=true&limit=1&page=2");
  assert.deepEqual(slugs(second.data), ["delta"]);
  assert.deepEqual(second.meta, { page: 2, limit: 1, total: 2, pages: 2 });
});

test("GET /restaurants sorts missing values last in both directions", async () => {
  const cases: [sort: string, expected: string[]][] = [
    // Price sorts on the most a person typically spends
    ["price", ["gamma", "delta", "alpha", "beta"]],
    ["-price", ["alpha", "delta", "gamma", "beta"]],
    ["rating", ["delta", "gamma", "alpha", "beta"]],
    ["-rating", ["alpha", "gamma", "delta", "beta"]],
    ["reviews", ["beta", "delta", "gamma", "alpha"]],
    ["-reviews", ["alpha", "gamma", "delta", "beta"]],
    // Ignores case: "BETA" comes before "Burger"
    ["name", ["beta", "gamma", "delta", "alpha"]],
    ["-name", ["alpha", "delta", "gamma", "beta"]],
  ];
  for (const [sort, expected] of cases) {
    assert.deepEqual(slugs((await list(`sort=${sort}`)).data), expected, sort);
  }
});

test("GET /restaurants pages through results", async () => {
  const second = await list("limit=3&page=2");
  assert.deepEqual(slugs(second.data), ["beta"]);
  assert.deepEqual(second.meta, { page: 2, limit: 3, total: 4, pages: 2 });

  const pastTheEnd = await list("limit=3&page=3");
  assert.deepEqual(pastTheEnd.data, []);
  assert.equal(pastTheEnd.meta.total, 4);

  const fullPage = await list("limit=50");
  assert.equal(fullPage.data.length, 4);

  const noMatch = await list("q=nothing");
  assert.deepEqual(noMatch.meta, { page: 1, limit: 20, total: 0, pages: 0 });
});

test("GET /restaurants/near returns precise places within 2 km, nearest first", async () => {
  const res = await app.request("/restaurants/near?lat=41.0007&lng=71.6683");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");
  assert.deepEqual(await res.json(), [
    { ...summary(alpha), distance_m: 0 },
    { ...summary(beta), distance_m: 1113 },
  ]);
});

test("GET /restaurants/near includes city-centre pins only when asked", async () => {
  const nearby = await near("lat=41.0007&lng=71.6683&include_imprecise=true");
  assert.deepEqual(
    nearby.map(({ slug, distance_m }) => [slug, distance_m]),
    [
      ["alpha", 0],
      ["delta", 59],
      ["beta", 1113],
    ],
  );
});

test("GET /restaurants/near filters", async () => {
  const center = "lat=41.0007&lng=71.6683";
  const cases: [query: string, expected: string[]][] = [
    ["radius_km=1", ["alpha"]],
    ["radius_km=30", ["alpha", "beta", "gamma"]],
    ["radius_km=30&type=cafe,fast_food", ["beta", "gamma"]],
    ["radius_km=30&cuisine=GRILL,burgers", ["alpha", "gamma"]],
    ["radius_km=30&min_rating=4", ["alpha", "gamma"]],
    ["radius_km=30&limit=2", ["alpha", "beta"]],
    ["radius_km=30&open_now=true", ["alpha"]],
    ["radius_km=30&open_now=true&include_imprecise=true", ["alpha", "delta"]],
    ["radius_km=30&open_now=true&include_imprecise=true&limit=1", ["alpha"]],
  ];
  for (const [query, expected] of cases) {
    assert.deepEqual(slugs(await near(`${center}&${query}`)), expected, query);
  }

  const res = await app.request(`/restaurants/near?${center}&open_now=true`);
  assert.equal(res.headers.get("cache-control"), null);
});

test("GET /restaurants/filters counts the available options", async () => {
  const res = await app.request("/restaurants/filters");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=3600");
  assert.deepEqual(await res.json(), {
    types: [
      { value: "cafe", count: 1 },
      { value: "fast_food", count: 1 },
      { value: "restaurant", count: 1 },
      { value: "tea_house", count: 1 },
    ],
    cuisines: [
      { value: "Burgers", count: 1 },
      { value: "Fast food", count: 1 },
      { value: "Grill", count: 1 },
      { value: "Turkish", count: 1 },
      { value: "Uzbek", count: 1 },
    ],
    services: [
      { value: "delivery", count: 2 },
      { value: "dine_in", count: 2 },
      { value: "takeaway", count: 2 },
    ],
    cities: [
      { value: "Namangan", count: 3 },
      { value: "Yangiqo'rg'on", count: 1 },
    ],
    price: { min: 50_000, max: 250_000 },
  });
});

test("GET /restaurants/filters works with no restaurants", async () => {
  await db.collection("restaurants").deleteMany({});

  const res = await app.request("/restaurants/filters");

  assert.deepEqual(await res.json(), {
    types: [],
    cuisines: [],
    services: [],
    cities: [],
    price: { min: null, max: null },
  });
});

test("GET /restaurants/:slug returns the full restaurant and whether it is open now", async () => {
  const res = await app.request("/restaurants/alpha");

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");
  assert.deepEqual(await res.json(), { ...alpha, open_now: true });

  const closed = (await (await app.request("/restaurants/gamma")).json()) as { open_now: unknown };
  assert.equal(closed.open_now, false);
  const unknown = (await (await app.request("/restaurants/beta")).json()) as { open_now: unknown };
  assert.equal(unknown.open_now, null);
});

test("GET /restaurants/:slug returns 404 for an unknown slug", async () => {
  const res = await app.request("/restaurants/nope");

  assert.equal(res.status, 404);
  assert.equal(res.headers.get("cache-control"), null);
  assert.deepEqual(await res.json(), { error: "Restaurant not found" });
});

test("restaurant endpoints reject bad parameters and name the one at fault", async () => {
  const cases: [path: string, param: string][] = [
    ["/restaurants?q=", "q"],
    ["/restaurants?q=%00", "q"],
    ["/restaurants?type=bar", "type"],
    ["/restaurants?type=cafe,", "type"],
    ["/restaurants?cuisine=", "cuisine"],
    ["/restaurants?cuisine=Uzbek,,Grill", "cuisine"],
    ["/restaurants?services=wifi", "services"],
    ["/restaurants?min_rating=5.1", "min_rating"],
    ["/restaurants?min_reviews=-1", "min_reviews"],
    ["/restaurants?min_reviews=1.5", "min_reviews"],
    ["/restaurants?max_price=cheap", "max_price"],
    ["/restaurants?max_price=-1", "max_price"],
    ["/restaurants?has_price=yes", "has_price"],
    ["/restaurants?has_photos=1", "has_photos"],
    ["/restaurants?open_now=false", "open_now"],
    ["/restaurants?sort=distance", "sort"],
    ["/restaurants?sort=constructor", "sort"],
    ["/restaurants?page=0", "page"],
    ["/restaurants?limit=0", "limit"],
    ["/restaurants?limit=51", "limit"],
    ["/restaurants/near?lng=71", "lat"],
    ["/restaurants/near?lat=41", "lng"],
    ["/restaurants/near?lat=91&lng=71", "lat"],
    ["/restaurants/near?lat=41&lng=181", "lng"],
    ["/restaurants/near?lat=41&lng=71&radius_km=31", "radius_km"],
    ["/restaurants/near?lat=41&lng=71&limit=51", "limit"],
    ["/restaurants/near?lat=41&lng=71&type=bar", "type"],
    ["/restaurants/near?lat=41&lng=71&open_now=yes", "open_now"],
    ["/restaurants/near?lat=41&lng=71&include_imprecise=1", "include_imprecise"],
  ];
  for (const [path, param] of cases) {
    const res = await app.request(path);
    assert.equal(res.status, 400, path);
    const { error } = (await res.json()) as { error: string };
    assert.ok(error.startsWith(`${param} `), `${path}: ${error}`);
  }
});
