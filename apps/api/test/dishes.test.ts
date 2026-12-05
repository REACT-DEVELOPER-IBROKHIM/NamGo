import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type { Dish, DishDetail, OpeningHours, Restaurant } from "@namgo/shared";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";
import type { AskGuide } from "../src/guide.ts";
import type { DishDoc } from "../src/i18n.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_dishes");

const noGuide: AskGuide = async () => {
  throw new Error("not used");
};
const app = createApp(db, noGuide, () => new Date("2026-12-09T18:30:00Z"));

const allDay = { open: "00:00", close: "24:00" };
const openHours: OpeningHours = {
  mon: allDay,
  tue: allDay,
  wed: allDay,
  thu: allDay,
  fri: allDay,
  sat: allDay,
  sun: allDay,
};

const base: Restaurant = {
  slug: "alpha",
  name: "Istanbul Grill House",
  alt_names: ["Стамбул"],
  type: "restaurant",
  category: "Turkish restaurant",
  cuisines: ["Turkish"],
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
  services: ["dine_in"],
  opening_hours: openHours,
  rating: {
    google: { score: 4.3, count: 146 },
    yandex: null,
    average: 4.9,
    total_reviews: 146,
  },
  images: [],
  links: { google_maps: "https://example.com/alpha", yandex_maps: null },
  sources: ["google"],
  scraped_at: "2026-12-04",
};
const rating = (average: number) => ({ ...base.rating, average });
const alpha: Restaurant = base;
const beta: Restaurant = { ...base, slug: "beta", cuisines: ["Uzbek"], rating: rating(4.1) };
const gamma: Restaurant = { ...base, slug: "gamma", cuisines: ["uzbek"], rating: rating(4.6) };

const dish: Dish = {
  slug: "plov",
  name: "Plov",
  description: "Rice with lamb",
  meal: ["lunch"],
  vegetarian: false,
  price: { currency: "UZS", min: 40_000, max: 60_000 },
  served_at: ["beta"],
  served_by_cuisine: ["Uzbek"],
  source: "verified",
};
const plov: DishDoc = { ...dish, translations: { ru: { name: "Плов" } } };
const somsa: DishDoc = {
  ...dish,
  slug: "somsa",
  name: "Somsa",
  served_at: [],
  translations: undefined,
};

beforeEach(async () => {
  await db.collection("dishes").deleteMany({});
  await db.collection("restaurants").deleteMany({});
  await db.collection<DishDoc>("dishes").insertMany([plov, somsa]);
  await db.collection<Restaurant>("restaurants").insertMany([alpha, beta, gamma]);
});

after(() => client.close());

test("GET /dishes lists dishes sorted by name in the language", async () => {
  const res = await app.request("/dishes?lang=ru");
  assert.equal(res.status, 200);
  const dishes = (await res.json()) as Dish[];
  assert.equal(dishes.length, 2);
  // The Russian collation puts Cyrillic first
  assert.deepEqual(
    dishes.map((d) => d.name),
    ["Плов", "Somsa"],
  );
  assert.equal("translations" in dishes[0], false);
});

test("GET /dishes/:slug puts served_at first, then cuisine matches by rating", async () => {
  const res = await app.request("/dishes/plov");
  assert.equal(res.status, 200);
  const detail = (await res.json()) as DishDetail;
  assert.deepEqual(
    detail.restaurants.map((r) => r.slug),
    ["beta", "gamma"],
  );
  // Only places on the dish's own list are confirmed; cuisine matches are a guess
  assert.deepEqual(
    detail.restaurants.map((r) => [r.slug, r.confirmed]),
    [
      ["beta", true],
      ["gamma", false],
    ],
  );
  for (const r of detail.restaurants) {
    assert.equal("alt_names" in r, false);
    assert.equal("links" in r, false);
    assert.equal("category" in r, false);
  }
  assert.equal("translations" in detail, false);
});

test("GET /dishes/:slug matches cuisines whatever their case", async () => {
  const detail = (await (await app.request("/dishes/somsa")).json()) as DishDetail;
  assert.deepEqual(
    detail.restaurants.map((r) => r.slug),
    ["gamma", "beta"],
  );
  assert.ok(detail.restaurants.every((r) => r.confirmed === false));
});

test("GET /dishes/:slug returns 404 for an unknown dish", async () => {
  const res = await app.request("/dishes/nope");
  assert.equal(res.status, 404);
  assert.equal(typeof ((await res.json()) as { error: string }).error, "string");
});
