import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";

const db = client.db("namgo_test");
const app = createApp(db);

beforeEach(() => db.dropDatabase());
after(() => client.close());

test("GET /health reports ok when the database answers", async () => {
  const res = await app.request("/health");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("GET /places returns places sorted by name, without database ids", async () => {
  await db.collection("places").insertMany([
    { slug: "b", name: "Babur Park", description: "Park" },
    { slug: "a", name: "Afsona", description: "Valley" },
  ]);

  const res = await app.request("/places");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [
    { slug: "a", name: "Afsona", description: "Valley" },
    { slug: "b", name: "Babur Park", description: "Park" },
  ]);
});

const festival = {
  slug: "flower-festival",
  title: "Flower Festival",
  category: "festival",
  isFeatured: true,
  startDate: "2026-05-24",
  endDate: "2026-07-12",
  venueName: "Babur Park",
  description: "Flowers everywhere.",
  source: "verified",
};
const festivalDoc = {
  ...festival,
  translations: {
    ru: { title: "Фестиваль цветов", venueName: "Парк Бабура" },
    uz: { title: "Gullar festivali" },
  },
};

test("GET /events stays English and hides translations when no language is asked for", async () => {
  await db.collection("events").insertOne(festivalDoc);

  const res = await app.request("/events");

  assert.deepEqual(await res.json(), [festival]);
});

test("GET /events?lang=ru translates each field and falls back to English for the rest", async () => {
  await db.collection("events").insertOne(festivalDoc);

  const res = await app.request("/events?lang=ru");

  assert.deepEqual(await res.json(), [
    { ...festival, title: "Фестиваль цветов", venueName: "Парк Бабура" },
  ]);
});

test("GET /events with an unknown language answers in English", async () => {
  await db.collection("events").insertOne(festivalDoc);

  const res = await app.request("/events?lang=fr");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [festival]);
});

test("GET /trending?lang=uz translates the item", async () => {
  await db.collection("trending").insertOne({
    slug: "plov",
    dish: "Wedding plov",
    placeName: "Plov House",
    label: "Hot this week",
    rank: 1,
    source: "demo",
    translations: { uz: { dish: "Toʻy oshi", label: "Bu hafta ommabop" } },
  });

  const res = await app.request("/trending?lang=uz");

  assert.deepEqual(await res.json(), [
    {
      slug: "plov",
      dish: "Toʻy oshi",
      placeName: "Plov House",
      label: "Bu hafta ommabop",
      rank: 1,
      source: "demo",
    },
  ]);
});

test("GET /trending/places?lang=ru returns places by rank, translated", async () => {
  await db.collection("trending_places").insertMany([
    { slug: "b", name: "Bazaar", area: "Centre", label: "Rising", rank: 2, source: "demo" },
    {
      slug: "a",
      name: "Babur Park",
      area: "Centre",
      label: "Hot this week",
      rank: 1,
      source: "demo",
      translations: { ru: { name: "Парк Бабура", label: "Хит недели" } },
    },
  ]);

  const res = await app.request("/trending/places?lang=ru");

  assert.deepEqual(await res.json(), [
    {
      slug: "a",
      name: "Парк Бабура",
      area: "Centre",
      label: "Хит недели",
      rank: 1,
      source: "demo",
    },
    { slug: "b", name: "Bazaar", area: "Centre", label: "Rising", rank: 2, source: "demo" },
  ]);
});

test("GET /spots?lang=uz returns spots by rank, translated", async () => {
  await db.collection("city_spots").insertMany([
    { slug: "b", name: "Chust plov", kind: "Local dish", area: "Chust", rank: 2, source: "demo" },
    {
      slug: "a",
      name: "Ancient Akhsikent",
      kind: "Ancient city",
      area: "Toʻraqoʻrgʻon",
      rank: 1,
      source: "demo",
      translations: { uz: { name: "Qadimgi Axsikent", kind: "Qadimiy shahar" } },
    },
  ]);

  const res = await app.request("/spots?lang=uz");

  assert.deepEqual(
    (await res.json()).map((s: { name: string; kind: string }) => [s.name, s.kind]),
    [
      ["Qadimgi Axsikent", "Qadimiy shahar"],
      ["Chust plov", "Local dish"],
    ],
  );
});

test("GET /places?lang=ru sorts by the translated name", async () => {
  await db.collection("places").insertMany([
    {
      slug: "a",
      name: "Afsona",
      description: "Valley",
      translations: { ru: { name: "Яблоневый сад" } },
    },
    {
      slug: "b",
      name: "Babur Park",
      description: "Park",
      translations: { ru: { name: "Парк Бабура" } },
    },
  ]);

  const res = await app.request("/places?lang=ru");

  assert.deepEqual(
    (await res.json()).map((p: { name: string }) => p.name),
    ["Парк Бабура", "Яблоневый сад"],
  );
});

const session = (slug: string, date: string, startTime: string, eventSlug = "flower-festival") => ({
  slug,
  eventSlug,
  act: "folk-ensemble",
  date,
  startTime,
  endTime: "23:00",
  title: `Session ${slug}`,
  performer: null,
  venueName: "Babur Park",
  stage: null,
  description: "Music.",
  isHighlight: false,
  source: "demo",
});

test("GET /events/:slug/program lists that event's sessions by date, then time", async () => {
  await db
    .collection("program")
    .insertMany([
      session("late", "2026-05-25", "19:00"),
      session("other-event", "2026-05-24", "09:00", "fashion-week"),
      session("evening", "2026-05-24", "19:00"),
      session("morning", "2026-05-24", "10:00"),
    ]);

  const res = await app.request("/events/flower-festival/program");

  assert.equal(res.status, 200);
  assert.deepEqual(
    (await res.json()).map((s: { slug: string }) => s.slug),
    ["morning", "evening", "late"],
  );
});

test("GET /events/:slug/program?lang=uz translates each session", async () => {
  await db.collection("program").insertOne({
    ...session("opening", "2026-05-24", "10:00"),
    translations: { uz: { title: "Ochilish", venueName: "Bobur bogʻi" } },
  });

  const res = await app.request("/events/flower-festival/program?lang=uz");

  assert.deepEqual(await res.json(), [
    { ...session("opening", "2026-05-24", "10:00"), title: "Ochilish", venueName: "Bobur bogʻi" },
  ]);
});

test("GET /events/:slug/program is empty for an event without a program", async () => {
  const res = await app.request("/events/nothing-here/program");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});
