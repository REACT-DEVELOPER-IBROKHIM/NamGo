import assert from "node:assert/strict";
import { test } from "node:test";
import type { LayoutStop, TripLayout, TripPick } from "@namgo/shared";
import { MAX_STOPS_PER_DAY } from "./edit.ts";
import {
  applyEdit,
  focusAfterEdit,
  moveTargets,
  priceRange,
  somRange,
  usdRange,
  weekday,
} from "./plan.ts";

const sight = (slug: string): LayoutStop => ({ kind: "sight", slug });
const rest: LayoutStop = { kind: "rest" };
const breakfast: LayoutStop = { kind: "meal", meal: "breakfast", at: "hotel", slug: "inn" };
const plov: LayoutStop = {
  kind: "meal",
  meal: "lunch",
  at: "restaurant",
  slug: "oshxona",
  dish: "plov",
};
const suggested: LayoutStop = {
  kind: "meal",
  meal: "dinner",
  at: "restaurant",
  slug: "choyxona",
  suggested: true,
};

const picks: TripPick[] = [
  { kind: "sight", slug: "a" },
  { kind: "sight", slug: "b" },
  { kind: "dish", slug: "plov" },
  { kind: "hotel", slug: "inn" },
];

test("somRange is compact, one number when both ends match", () => {
  assert.equal(somRange(1_200_000, 1_800_000), "1.2M–1.8M");
  assert.equal(somRange(80_000, 80_000), "80K");
});

test("priceRange ends with the currency once", () => {
  assert.equal(priceRange(80_000, 120_000), "80K–120K UZS");
  assert.equal(priceRange(50_000, 50_000), "50K UZS");
});

test("usdRange rounds to $5, and a cost above nothing is at least $5", () => {
  assert.equal(usdRange(250_000, 460_000, 12_500), "$20–35");
  assert.equal(usdRange(10_000, 30_000, 12_500), "$5");
  assert.equal(usdRange(0, 130_000, 12_500), "$0–10");
  assert.equal(usdRange(0, 0, 12_500), "$0");
});

test("weekday is short and in the language asked for", () => {
  assert.equal(weekday("2026-12-05", "en"), "Sat");
  assert.equal(weekday("2026-12-05", "ru"), "сб");
});

test("applyEdit moves within a day and keeps the picks", () => {
  const layout: TripLayout = [[sight("a"), sight("b")]];
  const next = applyEdit(layout, picks, { type: "down", day: 0, index: 0 });
  assert.deepEqual(next?.layout, [[sight("b"), sight("a")]]);
  assert.equal(next?.picks, picks);
});

test("applyEdit returns null when nothing would change", () => {
  const layout: TripLayout = [[sight("a")]];
  assert.equal(applyEdit(layout, picks, { type: "up", day: 0, index: 0 }), null);
  assert.equal(applyEdit(layout, picks, { type: "remove", day: 3, index: 0 }), null);
});

test("removing a stop drops its pick", () => {
  const layout: TripLayout = [[sight("a"), plov]];
  const next = applyEdit(layout, picks, { type: "remove", day: 0, index: 1 });
  assert.deepEqual(next?.layout, [[sight("a")]]);
  assert.deepEqual(
    next?.picks.map((p) => p.slug),
    ["a", "b", "inn"],
  );
});

test("removing a pickless stop only edits the layout", () => {
  const layout: TripLayout = [[breakfast, sight("a"), rest]];
  const noBreakfast = applyEdit(layout, picks, { type: "remove", day: 0, index: 0 });
  assert.deepEqual(noBreakfast?.layout, [[sight("a"), rest]]);
  assert.equal(noBreakfast?.picks, picks);
  const noRest = applyEdit(layout, picks, { type: "remove", day: 0, index: 2 });
  assert.equal(noRest?.picks, picks);
});

test("removing one of two stops for the same pick keeps the pick", () => {
  const layout: TripLayout = [[sight("a")], [sight("a")]];
  const next = applyEdit(layout, picks, { type: "remove", day: 1, index: 0 });
  assert.deepEqual(
    next?.picks.map((p) => p.slug),
    ["a", "b", "plov", "inn"],
  );
});

test("applyEdit moves to another day and swaps a restaurant", () => {
  const layout: TripLayout = [[sight("a"), suggested], [sight("b")]];
  assert.deepEqual(
    applyEdit(layout, picks, { type: "toDay", day: 0, index: 0, toDay: 1 })?.layout,
    [[suggested], [sight("b"), sight("a")]],
  );
  assert.deepEqual(
    applyEdit(layout, picks, { type: "swap", day: 0, index: 1, slug: "kafe" })?.layout[0][1],
    { ...suggested, slug: "kafe" },
  );
});

test("moveTargets lists every other day and marks the full ones", () => {
  const full = Array.from({ length: MAX_STOPS_PER_DAY }, () => sight("x"));
  assert.deepEqual(moveTargets([[sight("a")], full, []], 0), [
    { day: 1, full: true },
    { day: 2, full: false },
  ]);
  assert.deepEqual(moveTargets([[sight("a")]], 0), []);
});

test("focus follows a moved stop", () => {
  const layout: TripLayout = [[sight("b"), sight("a")]];
  assert.deepEqual(focusAfterEdit({ type: "up", day: 0, index: 1 }, layout), ["more-0-0"]);
  assert.deepEqual(focusAfterEdit({ type: "down", day: 0, index: 0 }, layout), ["more-0-1"]);
});

test("after a stop leaves, focus goes to the next stop, else the day tab", () => {
  const layout: TripLayout = [[sight("a"), sight("b")], [sight("c")]];
  assert.deepEqual(focusAfterEdit({ type: "remove", day: 0, index: 1 }, layout), ["more-0-1"]);
  assert.deepEqual(focusAfterEdit({ type: "remove", day: 0, index: 2 }, layout), ["tab-0"]);
  assert.deepEqual(focusAfterEdit({ type: "toDay", day: 1, index: 0, toDay: 0 }, [[], []]), [
    "tab-1",
  ]);
});

test("after a swap, focus stays on the swap button when there is still one", () => {
  const layout: TripLayout = [[suggested]];
  assert.deepEqual(focusAfterEdit({ type: "swap", day: 0, index: 0, slug: "x" }, layout), [
    "swap-0-0",
    "more-0-0",
  ]);
});
