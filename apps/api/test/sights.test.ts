import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type {
  NearbySightList,
  SightCategoryList,
  SightDetail,
  SightList,
  SightMap,
  SightModel3d,
} from "@namgo/shared";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";
import type { AskGuide } from "../src/guide.ts";
import {
  ensureSightIndexes,
  type SightDoc,
  toFeatureCollection,
  withModelUrl,
} from "../src/sights.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_sights");

const noGuide: AskGuide = async () => {
  throw new Error("not used");
};
const app = createApp(db, noGuide);

const created = new Date("2026-12-05T10:00:00Z");

// At the test centre point
const madrasah: SightDoc = {
  slug: "madrasah",
  name: "Mulla Kyrgyz Madrasah",
  description: "A madrasah.",
  translations: {
    uz: { name: "Mulla Qirgʻiz madrasasi", description: "Madrasa." },
    ru: { name: "Медресе Мулла-Киргиз", description: "Медресе." },
  },
  category: "historical",
  tags: ["madrasah", "architecture"],
  city: "Namangan",
  district: "Namangan city",
  region: "Namangan Region",
  address: "1 Test St",
  location: { type: "Point", coordinates: [71.6683, 41.0007] },
  location_precise: true,
  opening_hours: "08:00–17:00",
  entry_fee: "Free",
  sources: ["https://example.com/madrasah"],
  status: "active",
  source_type: "web_research",
  model3d: {
    path: "models/madrasah.glb",
    format: "glb",
    size_bytes: 1000,
    triangles: 12,
    heading_deg: 90,
    scale: 1,
  },
  created_at: created,
  updated_at: created,
};

// 0.01 degrees (1113 m) north, a town-level point
const bazaar: SightDoc = {
  ...madrasah,
  slug: "bazaar",
  name: "Chorsu Bazaar",
  translations: {
    uz: { name: "Chorsu bozori", description: "Bozor." },
    ru: { name: "Базар Чорсу", description: "Базар." },
  },
  category: "market",
  tags: ["bazaar", "shopping"],
  model3d: undefined,
  location: { type: "Point", coordinates: [71.6683, 41.0107] },
  location_precise: false,
  opening_hours: null,
  entry_fee: null,
};

// No location and no Russian translation, in a district with Uzbek apostrophes
const ruins: SightDoc = {
  ...madrasah,
  slug: "ruins",
  name: "Ancient Akhsikent",
  translations: { uz: { name: "Qadimgi Axsikent", description: "Xarobalar." } },
  category: "archaeological",
  tags: ["ruins", "silk-road"],
  city: "Toʻraqoʻrgʻon",
  district: "Toʻraqoʻrgʻon",
  location: null,
  location_precise: false,
};

// Hidden everywhere
const hidden = {
  ...madrasah,
  slug: "hidden",
  name: "Aaa Hidden",
  status: "draft",
} as unknown as SightDoc;

beforeEach(async () => {
  await db.dropDatabase();
  // The app creates indexes once, on its first request, so recreate them after each drop
  await ensureSightIndexes(db);
  // Copies, because insertMany adds _id to the objects it is given
  await db
    .collection("sights")
    .insertMany([madrasah, bazaar, ruins, hidden].map((s) => ({ ...s })));
});
after(() => client.close());

async function get<T>(path: string) {
  const res = await app.request(path);
  assert.equal(res.status, 200, path);
  return (await res.json()) as T;
}

async function status(path: string) {
  return (await app.request(path)).status;
}

const slugs = (body: { data: { slug: string }[] }) => body.data.map((sight) => sight.slug);

test("GET /sights lists active sights by name, in English, without translations or sources", async () => {
  const body = await get<SightList>("/sights");
  assert.deepEqual(slugs(body), ["ruins", "bazaar", "madrasah"]);
  assert.deepEqual(body.meta, { page: 1, limit: 20, total: 3, pages: 1, lang: "en" });

  const [first] = body.data;
  assert.equal(first.name, "Ancient Akhsikent");
  assert.equal("translations" in first, false);
  assert.equal("sources" in first, false);
  assert.equal("_id" in first, false);
  assert.equal(first.created_at, "2026-12-05T10:00:00.000Z");
});

test("GET /sights?lang= translates names and sorts by them, falling back to English", async () => {
  const ru = await get<SightList>("/sights?lang=ru");
  assert.equal(ru.meta.lang, "ru");
  // Russian order puts Cyrillic first, so the untranslated English name comes last
  assert.deepEqual(
    ru.data.map((sight) => sight.name),
    ["Базар Чорсу", "Медресе Мулла-Киргиз", "Ancient Akhsikent"],
  );
  assert.equal(ru.data[0].description, "Базар.");

  const uz = await get<SightList>("/sights?lang=uz");
  assert.deepEqual(slugs(uz), ["bazaar", "madrasah", "ruins"]);
  assert.equal(uz.data[0].name, "Chorsu bozori");

  // Unknown languages mean English, like the other endpoints
  assert.equal((await get<SightList>("/sights?lang=de")).meta.lang, "en");
});

test("GET /sights filters by category, district, city, tag and q", async () => {
  const filter = async (query: string) => slugs(await get<SightList>(`/sights?${query}`));

  assert.deepEqual(await filter("category=market"), ["bazaar"]);
  assert.deepEqual(await filter("category=market,historical"), ["bazaar", "madrasah"]);
  assert.deepEqual(await filter("district=namangan%20city"), ["bazaar", "madrasah"]);
  // Any apostrophe, or none in place of one, matches Uzbek's oʻ and gʻ
  assert.deepEqual(await filter("district=To'raqo'rg'on"), ["ruins"]);
  assert.deepEqual(await filter("city=Toʻraqoʻrgʻon"), ["ruins"]);
  assert.deepEqual(await filter("district=Torakurgan"), []);
  assert.deepEqual(await filter("tag=ruins,BAZAAR"), ["ruins", "bazaar"]);
  // q searches the name in every language and the tags
  assert.deepEqual(await filter("q=chorsu"), ["bazaar"]);
  assert.deepEqual(await filter("q=медресе"), ["madrasah"]);
  assert.deepEqual(await filter("q=silk"), ["ruins"]);
  assert.deepEqual(await filter("q=a.b"), []);
  assert.deepEqual(await filter("category=market&q=madrasah"), []);
});

test("GET /sights pages, with up to 100 a page", async () => {
  const body = await get<SightList>("/sights?limit=2&page=2");
  assert.deepEqual(slugs(body), ["madrasah"]);
  assert.deepEqual(body.meta, { page: 2, limit: 2, total: 3, pages: 2, lang: "en" });

  assert.equal(await status("/sights?limit=100"), 200);
  assert.equal(await status("/sights?limit=101"), 400);
  assert.equal(await status("/sights?limit=0"), 400);
  assert.equal(await status("/sights?page=0"), 400);
});

test("GET /sights rejects bad filters with a message", async () => {
  const res = await app.request("/sights?category=castle");
  assert.equal(res.status, 400);
  assert.match(((await res.json()) as { error: string }).error, /^category must be one or more of/);

  assert.equal(await status("/sights?q=%20"), 400);
  assert.equal(await status("/sights?tag=a,,b"), 400);
});

test("GET /sights/categories counts active sights in every category", async () => {
  const body = await get<SightCategoryList>("/sights/categories");
  assert.equal(body.data.length, 15);
  assert.deepEqual(body.meta, { total: 3 });

  const count = (category: string) => body.data.find((c) => c.value === category)?.count;
  assert.equal(count("historical"), 1);
  assert.equal(count("market"), 1);
  assert.equal(count("archaeological"), 1);
  assert.equal(count("park"), 0);
});

test("GET /sights/near finds sights with a location, nearest first", async () => {
  const body = await get<NearbySightList>("/sights/near?lat=41.0007&lng=71.6683&radius=2000");
  assert.deepEqual(slugs(body), ["madrasah", "bazaar"]);
  assert.deepEqual(
    body.data.map((sight) => sight.distance_m),
    [0, 1113],
  );
  assert.deepEqual(body.meta, { lat: 41.0007, lng: 71.6683, radius: 2000, count: 2, lang: "en" });
  assert.equal("sources" in body.data[0], false);

  const near = async (query: string) =>
    slugs(await get<NearbySightList>(`/sights/near?lat=41.0007&lng=71.6683&${query}`));
  assert.deepEqual(await near("radius=1000"), ["madrasah"]);
  assert.deepEqual(await near("category=market"), ["bazaar"]);
  assert.deepEqual(await near("precise_only=true"), ["madrasah"]);
  assert.deepEqual(await near("limit=1"), ["madrasah"]);

  const ru = await get<NearbySightList>("/sights/near?lat=41.0007&lng=71.6683&lang=ru");
  assert.equal(ru.data[0].name, "Медресе Мулла-Киргиз");
});

test("GET /sights/near needs a valid point and radius", async () => {
  assert.equal(await status("/sights/near?lng=71.6683"), 400);
  assert.equal(await status("/sights/near?lat=41.0007"), 400);
  assert.equal(await status("/sights/near?lat=91&lng=71.6683"), 400);
  assert.equal(await status("/sights/near?lat=41&lng=71&radius=0"), 400);
  assert.equal(await status("/sights/near?lat=41&lng=71&radius=100001"), 400);
});

test("GET /sights/:slug returns one active sight with its sources, in the requested language", async () => {
  const body = await get<SightDetail>("/sights/madrasah?lang=uz");
  assert.equal(body.data.name, "Mulla Qirgʻiz madrasasi");
  assert.equal(body.data.description, "Madrasa.");
  assert.deepEqual(body.data.sources, ["https://example.com/madrasah"]);
  assert.equal("translations" in body.data, false);
  assert.deepEqual(body.meta, { lang: "uz" });

  assert.equal(await status("/sights/nowhere"), 404);
  assert.equal(await status("/sights/hidden"), 404);
});

test("the first request creates the indexes", async () => {
  await db.dropDatabase();
  await db.collection("sights").insertOne({ ...madrasah });
  // A new app, which hasn't made a request yet
  const res = await createApp(db, noGuide).request("/sights");
  assert.equal(res.status, 200);

  const indexes = await db.collection("sights").indexes();
  const keys = indexes.map((index) => JSON.stringify(index.key));
  assert.ok(keys.includes('{"category":1,"name":1}'));
  assert.ok(keys.includes('{"district":1}'));
  assert.ok(keys.includes('{"tags":1}'));
  assert.ok(keys.includes('{"location":"2dsphere"}'));
  assert.equal(indexes.find((index) => index.key.slug === 1)?.unique, true);
});

const madrasahModel: SightModel3d = {
  url: "/models/madrasah.glb",
  format: "glb",
  size_bytes: 1000,
  triangles: 12,
  heading_deg: 90,
  scale: 1,
};

test("sights with a 3D model return it with a URL; the others leave model3d out", async () => {
  const list = await get<SightList>("/sights");
  const bySlug = new Map(list.data.map((sight) => [sight.slug, sight]));
  // The stored path stays in the database
  assert.deepEqual(bySlug.get("madrasah")?.model3d, madrasahModel);
  assert.equal("model3d" in (bySlug.get("bazaar") ?? {}), false);

  const detail = await get<SightDetail>("/sights/madrasah?lang=ru");
  assert.deepEqual(detail.data.model3d, madrasahModel);

  const near = await get<NearbySightList>("/sights/near?lat=41.0007&lng=71.6683&limit=1");
  assert.deepEqual(near.data[0].model3d, madrasahModel);
});

test("MODEL_BASE_URL prefixes model paths, and a stored url wins", async () => {
  const cdn = createApp(db, noGuide, undefined, "https://cdn.example.com/namgo");
  const detail = (await (await cdn.request("/sights/madrasah")).json()) as SightDetail;
  assert.equal(detail.data.model3d?.url, "https://cdn.example.com/namgo/models/madrasah.glb");

  const stored = { ...madrasahModel, path: "models/a.glb", url: "https://k.example.com/a.glb" };
  assert.equal(withModelUrl(stored, "https://cdn.example.com/")?.url, stored.url);
  assert.equal(withModelUrl(null, "/"), undefined);
});

test("GET /sights/map returns GeoJSON of active sights with a location", async () => {
  const res = await app.request("/sights/map?lang=uz");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/geo+json");
  assert.equal(res.headers.get("cache-control"), "public, max-age=300");

  const body = (await res.json()) as SightMap;
  assert.equal(body.type, "FeatureCollection");
  // ruins has no location and hidden isn't active
  assert.deepEqual(
    body.features.map((feature) => feature.id),
    ["bazaar", "madrasah"],
  );
  const madrasahFeature = body.features[1];
  assert.deepEqual(madrasahFeature.geometry, madrasah.location);
  assert.deepEqual(madrasahFeature.properties, {
    slug: "madrasah",
    title: "Mulla Qirgʻiz madrasasi",
    name: {
      en: "Mulla Kyrgyz Madrasah",
      uz: "Mulla Qirgʻiz madrasasi",
      ru: "Медресе Мулла-Киргиз",
    },
    category: "historical",
    district: "Namangan city",
    model3d: madrasahModel,
  });
  assert.equal(body.features[0].properties.model3d, null);
});

test("GET /sights/map filters by has_model and category", async () => {
  const ids = async (query: string) =>
    (await get<SightMap>(`/sights/map?${query}`)).features.map((feature) => feature.id);
  assert.deepEqual(await ids("has_model=1"), ["madrasah"]);
  assert.deepEqual(await ids("has_model=true"), ["madrasah"]);
  assert.deepEqual(await ids("has_model=0"), ["bazaar", "madrasah"]);
  assert.deepEqual(await ids("category=market"), ["bazaar"]);
  assert.deepEqual(await ids("category=market&has_model=1"), []);

  assert.equal(await status("/sights/map?has_model=yes"), 400);
  assert.equal(await status("/sights/map?category=castle"), 400);
});

test("toFeatureCollection skips sights without a point and falls back to English names", () => {
  const map = toFeatureCollection([{ ...madrasah }, { ...ruins }], "ru", "/");
  assert.deepEqual(
    map.features.map((feature) => feature.id),
    ["madrasah"],
  );
  const withoutRussian = toFeatureCollection(
    [{ ...ruins, location: madrasah.location }],
    "ru",
    "/",
  );
  assert.equal(withoutRussian.features[0].properties.title, "Ancient Akhsikent");
  assert.equal(withoutRussian.features[0].properties.name.uz, "Qadimgi Axsikent");
});
