import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type { Hotel, RestaurantSummary } from "@namgo/shared";
import { client } from "../src/db.ts";
import type { DishDoc, EventDoc, SightDoc } from "../src/i18n.ts";
import { loadCatalog } from "../src/planner/catalog.ts";
import { dish, event, hotel, prefs, restaurant, sight } from "./fixtures/trip.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_trips");

const sightDoc: SightDoc = {
  ...sight("s"),
  name: "Sight s",
  translations: { ru: { name: "Место s" } },
};
const eventDoc: EventDoc = { ...event("e"), translations: { ru: { title: "Событие e" } } };
const dishDoc: DishDoc = {
  ...dish("d", { served_at: ["q"] }),
  translations: { ru: { name: "Блюдо" } },
};

beforeEach(async () => {
  for (const name of ["sights", "events", "dishes", "restaurants", "hotels"]) {
    await db.collection(name).deleteMany({});
  }
  await db.collection<SightDoc>("sights").insertMany([sightDoc, { ...sight("other") }]);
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

test("loadCatalog returns no sights when the collection is missing", async () => {
  await db.collection("sights").drop();
  const catalog = await loadCatalog(db, request, "en");
  assert.equal(catalog.sights.size, 0);
});
