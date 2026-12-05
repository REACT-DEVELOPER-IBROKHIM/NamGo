import assert from "node:assert/strict";
import { test } from "node:test";
import type { Trip, TripLayout, TripPick } from "@namgo/shared";
import {
  applyArrange,
  defaultPrefs,
  EMPTY_TRIP,
  hasPick,
  picksFromLayout,
  sanitize,
  type TripState,
  togglePick,
} from "./state.ts";

const sight = (slug: string): TripPick => ({ kind: "sight", slug });
const hotel = (slug: string): TripPick => ({ kind: "hotel", slug });

const trip = (layout: TripLayout): Trip => ({
  version: 1,
  plannedBy: "auto",
  days: [],
  layout,
  hotel: null,
  unplaced: [],
  cost: { currency: "UZS", min: 0, max: 0, unknownFees: false },
});

test("togglePick adds and then removes the same pick", () => {
  const added = togglePick(EMPTY_TRIP, sight("a"));
  assert.equal(hasPick(added.picks, sight("a")), true);
  const removed = togglePick(added, sight("a"));
  assert.deepEqual(removed.picks, []);
});

test("a second hotel replaces the first", () => {
  const s = togglePick(togglePick(EMPTY_TRIP, hotel("h1")), hotel("h2"));
  assert.deepEqual(s.picks, [hotel("h2")]);
});

test("the 41st pick is refused", () => {
  let s = EMPTY_TRIP;
  for (let i = 0; i < 40; i++) s = togglePick(s, sight(`s${i}`));
  assert.equal(s.picks.length, 40);
  assert.equal(togglePick(s, sight("extra")), s);
});

test("toggling with a layout marks the trip stale", () => {
  const withLayout: TripState = { ...EMPTY_TRIP, layout: [[{ kind: "rest" }]] };
  assert.equal(togglePick(withLayout, sight("a")).stale, true);
  assert.equal(togglePick(EMPTY_TRIP, sight("a")).stale, false);
});

test("applyArrange with a failure returns the same state", () => {
  assert.equal(applyArrange(EMPTY_TRIP, { ok: false }), EMPTY_TRIP);
});

test("applyArrange copies the layout and picks", () => {
  const layout: TripLayout = [[{ kind: "sight", slug: "a" }]];
  const t = trip(layout);
  const picks = [sight("a")];
  const s = applyArrange(
    { ...EMPTY_TRIP, stale: true },
    { ok: true, trip: t, locale: "ru" },
    picks,
  );
  assert.equal(s.trip, t);
  assert.equal(s.layout, layout);
  assert.equal(s.tripLocale, "ru");
  assert.equal(s.stale, false);
  assert.deepEqual(s.picks, picks);
});

test("picksFromLayout skips suggested meals and rest stops", () => {
  const layout: TripLayout = [
    [
      { kind: "sight", slug: "a" },
      { kind: "rest" },
      { kind: "meal", meal: "lunch", at: "restaurant", slug: "r1", suggested: true },
      { kind: "meal", meal: "dinner", at: "restaurant", slug: "r2", dish: "plov" },
      { kind: "meal", meal: "breakfast", at: "hotel", slug: "h1" },
    ],
    [
      { kind: "event", slug: "e" },
      { kind: "sight", slug: "a" },
    ],
  ];
  assert.deepEqual(picksFromLayout(layout, "h1"), [
    sight("a"),
    { kind: "dish", slug: "plov" },
    { kind: "event", slug: "e" },
    hotel("h1"),
  ]);
});

test("defaultPrefs starts today for two people", () => {
  assert.equal(defaultPrefs("2026-12-05").startDate, "2026-12-05");
  assert.equal(defaultPrefs("2026-12-05").days, 2);
});

test("sanitize falls back to an empty trip for bad shapes", () => {
  for (const bad of [null, "x", { picks: "a" }, { trip: { version: 2 } }]) {
    assert.deepEqual(sanitize(bad), EMPTY_TRIP);
  }
  assert.deepEqual(sanitize({ ...EMPTY_TRIP, picks: [{ kind: "nope", slug: "a" }] }), EMPTY_TRIP);
});

test("sanitize keeps a valid state", () => {
  const layout: TripLayout = [[{ kind: "sight", slug: "a" }]];
  const state: TripState = {
    picks: [sight("a")],
    prefs: defaultPrefs("2026-12-05"),
    layout,
    trip: trip(layout),
    tripLocale: "en",
    stale: true,
  };
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(state))), state);
});

test("a meal with a dish is only the dish pick", () => {
  const layout: TripLayout = [
    [{ kind: "meal", meal: "lunch", at: "restaurant", slug: "r1", dish: "manti" }],
  ];
  assert.deepEqual(picksFromLayout(layout, null), [{ kind: "dish", slug: "manti" }]);
});

test("a non-suggested meal without a dish is a restaurant pick", () => {
  const layout: TripLayout = [[{ kind: "meal", meal: "lunch", at: "restaurant", slug: "r1" }]];
  assert.deepEqual(picksFromLayout(layout, null), [{ kind: "restaurant", slug: "r1" }]);
});

test("sanitize drops incomplete prefs but keeps the picks", () => {
  const { interests: _, ...partial } = defaultPrefs("2026-12-05");
  const s = sanitize({ ...EMPTY_TRIP, picks: [sight("a")], prefs: partial });
  assert.equal(s.prefs, null);
  assert.deepEqual(s.picks, [sight("a")]);
  assert.equal(
    sanitize({ ...EMPTY_TRIP, prefs: { ...defaultPrefs("2026-12-05"), days: 9 } }).prefs,
    null,
  );
});

test("sanitize rejects a layout with a bad stop", () => {
  for (const stop of [null, { kind: "nope" }, { kind: "sight" }, { kind: "meal", slug: "r" }]) {
    assert.deepEqual(sanitize({ ...EMPTY_TRIP, layout: [[stop]] }), EMPTY_TRIP);
  }
  assert.deepEqual(sanitize({ ...EMPTY_TRIP, trip: { version: 1 } }), EMPTY_TRIP);
});

test("sanitize cuts picks to the maximum", () => {
  const picks = Array.from({ length: 45 }, (_, i) => sight(`s${i}`));
  assert.equal(sanitize({ ...EMPTY_TRIP, picks }).picks.length, 40);
});
