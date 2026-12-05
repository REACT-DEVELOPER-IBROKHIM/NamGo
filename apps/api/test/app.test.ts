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

test("GET /events/:slug/agenda groups the program by day, in time order, translated", async () => {
  const slot = (date: string, start: string, title: string) => ({
    slug: `${date}-${start}`,
    eventSlug: "fest",
    date,
    start,
    title,
    venue: "Park",
    category: "concert",
    source: "demo",
    translations: { uz: { title: `${title} (uz)` } },
  });
  await db
    .collection("agenda")
    .insertMany([
      slot("2026-06-01", "19:00", "Concert"),
      slot("2026-05-24", "11:00", "Parade"),
      slot("2026-05-24", "09:00", "Opening"),
      { ...slot("2026-05-24", "10:00", "Elsewhere"), eventSlug: "other" },
    ]);

  const res = await app.request("/events/fest/agenda?lang=uz");

  const days: { date: string; items: { title: string }[] }[] = await res.json();
  assert.deepEqual(
    days.map((d) => [d.date, d.items.map((i) => i.title)]),
    [
      ["2026-05-24", ["Opening (uz)", "Parade (uz)"]],
      ["2026-06-01", ["Concert (uz)"]],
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
