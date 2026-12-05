import assert from "node:assert/strict";
import { test } from "node:test";
import type { CityEvent, Dish } from "@namgo/shared";
import { buildNames, pickKey } from "./names.ts";

test("pickKey joins kind and slug", () => {
  assert.equal(pickKey({ kind: "dish", slug: "plov" }), "dish:plov");
});

test("buildNames keys each catalog by its kind", () => {
  const names = buildNames({
    dishes: [{ slug: "plov", name: "Plov" } as Dish],
    sights: [{ slug: "mosque", name: "Mullo Qirgʻiz" }],
    events: [{ slug: "fest", title: "Flower festival" } as CityEvent],
    restaurants: [{ slug: "oshxona", name: "Oshxona" }],
    hotels: [{ slug: "grand", name: "Grand" }],
  });
  assert.deepEqual(names, {
    "dish:plov": "Plov",
    "sight:mosque": "Mullo Qirgʻiz",
    "event:fest": "Flower festival",
    "restaurant:oshxona": "Oshxona",
    "hotel:grand": "Grand",
  });
});

test("buildNames leaves out catalogs that are null or missing", () => {
  const names = buildNames({
    dishes: null,
    sights: [{ slug: "a", name: "A" }],
    hotels: undefined,
  });
  assert.deepEqual(names, { "sight:a": "A" });
});
