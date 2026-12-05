import assert from "node:assert/strict";
import { test } from "node:test";
import type { LayoutStop, TripLayout } from "@namgo/shared";
import {
  MAX_STOPS_PER_DAY,
  moveDown,
  moveToDay,
  moveUp,
  pickOfStop,
  removeStop,
  swapRestaurant,
} from "./edit.ts";

const sight = (slug: string): LayoutStop => ({ kind: "sight", slug });
const layout = (): TripLayout => [[sight("a"), sight("b"), sight("c")], [sight("d")]];
const slugs = (l: TripLayout) => l.map((day) => day.map((s) => (s.kind === "rest" ? "-" : s.slug)));

test("moveUp and moveDown swap within a day", () => {
  assert.deepEqual(slugs(moveUp(layout(), 0, 1)), [["b", "a", "c"], ["d"]]);
  assert.deepEqual(slugs(moveDown(layout(), 0, 1)), [["a", "c", "b"], ["d"]]);
});

test("moves at the edges change nothing", () => {
  const l = layout();
  assert.equal(moveUp(l, 0, 0), l);
  assert.equal(moveDown(l, 0, 2), l);
  assert.equal(moveUp(l, 5, 0), l);
});

test("moveToDay appends to the other day", () => {
  assert.deepEqual(slugs(moveToDay(layout(), 0, 0, 1)), [
    ["b", "c"],
    ["d", "a"],
  ]);
});

test("moveToDay is refused for a full or missing day", () => {
  const full: TripLayout = [
    [sight("a")],
    Array.from({ length: MAX_STOPS_PER_DAY }, () => sight("x")),
  ];
  assert.equal(moveToDay(full, 0, 0, 1), full);
  const l = layout();
  assert.equal(moveToDay(l, 0, 0, 9), l);
  assert.equal(moveToDay(l, 0, 0, 0), l);
});

test("removeStop drops one stop", () => {
  assert.deepEqual(slugs(removeStop(layout(), 0, 1)), [["a", "c"], ["d"]]);
});

test("swapRestaurant works only on restaurant meals", () => {
  const l = layout();
  assert.equal(swapRestaurant(l, 0, 0, "r2"), l);
  const meal: TripLayout = [
    [{ kind: "meal", meal: "lunch", at: "restaurant", slug: "r1", dish: "plov", suggested: true }],
  ];
  assert.deepEqual(swapRestaurant(meal, 0, 0, "r2"), [
    [{ kind: "meal", meal: "lunch", at: "restaurant", slug: "r2", dish: "plov", suggested: true }],
  ]);
  const hotelMeal: TripLayout = [[{ kind: "meal", meal: "lunch", at: "hotel", slug: "h" }]];
  assert.equal(swapRestaurant(hotelMeal, 0, 0, "r2"), hotelMeal);
});

test("pickOfStop says which pick a removed stop takes with it", () => {
  assert.deepEqual(pickOfStop(sight("a")), { kind: "sight", slug: "a" });
  assert.deepEqual(pickOfStop({ kind: "event", slug: "e" }), { kind: "event", slug: "e" });
  assert.deepEqual(
    pickOfStop({ kind: "meal", meal: "lunch", at: "restaurant", slug: "r", dish: "plov" }),
    { kind: "dish", slug: "plov" },
  );
  assert.deepEqual(pickOfStop({ kind: "meal", meal: "lunch", at: "restaurant", slug: "r" }), {
    kind: "restaurant",
    slug: "r",
  });
  assert.equal(
    pickOfStop({ kind: "meal", meal: "lunch", at: "restaurant", slug: "r", suggested: true }),
    null,
  );
  assert.equal(pickOfStop({ kind: "meal", meal: "lunch", at: "hotel", slug: "h" }), null);
  assert.equal(pickOfStop({ kind: "rest" }), null);
});
