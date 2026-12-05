import assert from "node:assert/strict";
import { test } from "node:test";
import type { Locale, TripPick, TripPrefs, TripStop } from "@namgo/shared";
import { toMinutes } from "../src/opening-hours.ts";
import { arrange } from "../src/planner/arrange.ts";
import type { Catalog } from "../src/planner/catalog.ts";
import { CITY_CENTRE } from "../src/planner/constants.ts";
import { reasons } from "../src/planner/copy.ts";
import { distanceKm, travel } from "../src/planner/geo.ts";
import { dayBlocks } from "../src/planner/timeline.ts";
import { catalog, event, everyDay, prefs, sight } from "./fixtures/trip.ts";

// 0.0089° of latitude north of the centre is about 0.99 km away
const NORTH: [number, number] = [CITY_CENTRE[0], CITY_CENTRE[1] + 0.0089];
const at = (coordinates: [number, number]) => ({ type: "Point" as const, coordinates });

const sights = (...slugs: string[]): TripPick[] => slugs.map((slug) => ({ kind: "sight", slug }));

function plan(c: Catalog, p: TripPrefs, picks: TripPick[], locale: Locale = "en") {
  return arrange(c, { prefs: p, picks }, locale);
}

const visits = (stops: TripStop[]) => stops.filter((s) => s.kind === "sight" || s.kind === "event");

test("travel walks short distances and takes a taxi for longer ones", () => {
  assert.ok(Math.abs(distanceKm(CITY_CENTRE, [71.648, 41.0169]) - 0.98965) < 0.001);
  assert.deepEqual(travel(0.98965, prefs()), { mode: "walk", minutes: 15 });
  assert.deepEqual(travel(0.98965, prefs({ withElders: true })), { mode: "taxi", minutes: 7 });
});

test("visits in a day follow each other with travel in between", () => {
  const c = catalog({ sights: [sight("a"), sight("b", { location: at(NORTH) })] });
  const trip = plan(c, prefs(), sights("a", "b"));

  assert.equal(trip.days.length, 1);
  assert.equal(trip.days[0].date, "2026-12-07");
  const stops = trip.days[0].stops;
  assert.deepEqual(
    stops.map((s) => [s.kind, s.slug, s.start]),
    [
      ["sight", "a", "09:30"],
      ["sight", "b", "10:45"],
    ],
  );
  assert.deepEqual(stops[0].travelNext, { mode: "walk", minutes: 15 });
  assert.equal(stops[1].travelNext, null);
  assert.deepEqual(stops[0].location, CITY_CENTRE);
  assert.equal(stops[0].reason, reasons("en").picked);
  assert.deepEqual(trip.layout, [
    [
      { kind: "sight", slug: "a" },
      { kind: "sight", slug: "b" },
    ],
  ]);
  assert.deepEqual(trip.unplaced, []);
});

test("a relaxed pace places at most 3 visits a day", () => {
  const slugs = ["a", "b", "c", "d", "e"];
  const c = catalog({ sights: slugs.map((slug) => sight(slug)) });
  const trip = plan(c, prefs({ pace: "relaxed" }), sights(...slugs));

  assert.equal(visits(trip.days[0].stops).length, 3);
  assert.equal(trip.unplaced.length, 2);
  assert.ok(trip.unplaced.every((u) => u.reason === "no_room"));

  const elders = plan(c, prefs({ pace: "relaxed", withElders: true }), sights(...slugs));
  const rest = elders.days[0].stops.find((s) => s.kind === "rest");
  assert.ok(rest);
  assert.equal(rest.start, "14:00");
  assert.equal(rest.minutes, 90);
  assert.equal(rest.slug, null);
  assert.equal(rest.title, reasons("en").restTitle);
  assert.equal(rest.reason, reasons("en").rest);
  assert.ok(elders.layout[0].some((s) => s.kind === "rest"));
});

test("a sight closed on the first day moves to a day it is open", () => {
  const m = sight("m", {
    opening_hours: { ...everyDay({ open: "09:00", close: "18:00" }), mon: null },
  });
  const c = catalog({ sights: [m] });

  const twoDays = plan(c, prefs({ days: 2 }), sights("m"));
  assert.deepEqual(visits(twoDays.days[0].stops), []);
  assert.deepEqual(
    visits(twoDays.days[1].stops).map((s) => s.slug),
    ["m"],
  );
  assert.equal(twoDays.days[1].date, "2026-12-08");

  const oneDay = plan(c, prefs(), sights("m"));
  assert.deepEqual(oneDay.unplaced, [{ pick: { kind: "sight", slug: "m" }, reason: "closed" }]);
});

test("a visit that would run past closing time is not placed", () => {
  const short = sight("short", {
    opening_hours: everyDay({ open: "09:00", close: "10:00" }),
    visit_minutes: 90,
  });
  const trip = plan(catalog({ sights: [short] }), prefs(), sights("short"));
  assert.deepEqual(visits(trip.days[0].stops), []);
  assert.deepEqual(trip.unplaced, [{ pick: { kind: "sight", slug: "short" }, reason: "closed" }]);
});

test("visits avoid the lunch block", () => {
  const slugs = ["a", "b", "c", "d"];
  const trip = plan(
    catalog({ sights: slugs.map((slug) => sight(slug)) }),
    prefs(),
    sights(...slugs),
  );
  const placed = visits(trip.days[0].stops);
  assert.equal(placed.length, 4);
  for (const stop of placed) {
    const start = toMinutes(stop.start);
    const end = start + stop.minutes;
    assert.ok(end <= toMinutes("12:30") || start >= toMinutes("13:30"), stop.start);
  }
});

test("a fixed event is placed once, on the first day it runs", () => {
  const concert = event("concert", {
    startDate: "2026-12-07",
    endDate: "2026-12-09",
    startTime: "19:00",
    minutes: 90,
  });
  const past = event("past", {
    startDate: "2026-11-01",
    endDate: "2026-11-02",
    startTime: "19:00",
  });
  const c = catalog({ events: [concert, past] });
  const picks: TripPick[] = [
    { kind: "event", slug: "concert" },
    { kind: "event", slug: "past" },
  ];
  const trip = plan(c, prefs({ days: 3 }), picks);

  const all = trip.days.flatMap((d) => d.stops.filter((s) => s.slug === "concert"));
  assert.equal(all.length, 1);
  assert.equal(trip.days[0].stops.find((s) => s.slug === "concert")?.start, "19:00");
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "event", slug: "past" }, reason: "not_on_dates" },
  ]);
});

test("a fixed event that covers the rest block drops the rest that day", () => {
  const talk = event("talk", { startTime: "14:00", minutes: 60 });
  const trip = plan(catalog({ events: [talk] }), prefs({ pace: "relaxed" }), [
    { kind: "event", slug: "talk" },
  ]);
  assert.deepEqual(
    trip.days[0].stops.map((s) => [s.kind, s.start]),
    [["event", "14:00"]],
  );
});

test("a meal block that clashes with a fixed event starts when the event ends", () => {
  const evening = { name: "event" as const, start: toMinutes("19:00"), end: toMinutes("20:30") };
  const blocks = dayBlocks(prefs(), false, [evening]);
  assert.deepEqual(
    blocks.map((b) => [b.name, b.start, b.end]),
    [
      ["lunch", toMinutes("12:30"), toMinutes("13:30")],
      ["event", toMinutes("19:00"), toMinutes("20:30")],
      ["dinner", toMinutes("20:30"), toMinutes("21:45")],
    ],
  );
});

test("a festival with no start time is placed once as a flexible visit", () => {
  const festival = event("festival", {
    category: "festival",
    startDate: "2026-12-07",
    endDate: "2026-12-09",
  });
  const trip = plan(catalog({ events: [festival] }), prefs({ days: 3 }), [
    { kind: "event", slug: "festival" },
  ]);
  const stops = trip.days.flatMap((d) => d.stops.filter((s) => s.slug === "festival"));
  assert.equal(stops.length, 1);
  assert.equal(stops[0].kind, "event");
  assert.equal(stops[0].reason, reasons("en").festival);
  assert.equal(stops[0].minutes, 120);
});

test("the same pick sent twice is placed once", () => {
  const trip = plan(catalog({ sights: [sight("a")] }), prefs(), sights("a", "a"));
  assert.equal(trip.days[0].stops.length, 1);
  assert.deepEqual(trip.unplaced, []);
});

test("a pick missing from the catalog is not available", () => {
  const trip = plan(catalog(), prefs(), sights("gone"));
  assert.deepEqual(trip.unplaced, [
    { pick: { kind: "sight", slug: "gone" }, reason: "not_available" },
  ]);
});

test("a place with no location has no travel to or from it", () => {
  const show = event("show", { location: null });
  const c = catalog({ sights: [sight("a")], events: [show] });
  const trip = plan(c, prefs(), [
    { kind: "event", slug: "show" },
    { kind: "sight", slug: "a" },
  ]);
  const stops = trip.days[0].stops;
  assert.deepEqual(
    stops.map((s) => s.slug),
    ["a", "show"],
  );
  assert.equal(stops[1].location, null);
  assert.equal(stops[0].travelNext, null);
  assert.equal(stops[1].travelNext, null);
});

test("the same input always gives the same plan", () => {
  const c = catalog({
    sights: [
      sight("a"),
      sight("b", { location: at(NORTH) }),
      sight("c", { location: at([71.66, 41.0]) }),
      sight("d", { location: at([71.63, 41.02]), opening_hours: null }),
      sight("e", { location: null }),
    ],
    events: [event("fest", { category: "festival" })],
  });
  const picks: TripPick[] = [...sights("e", "d", "c", "b", "a"), { kind: "event", slug: "fest" }];
  const p = prefs({ days: 2 });
  assert.deepEqual(plan(c, p, picks), plan(c, p, picks));
  const placed = plan(c, p, picks).days.flatMap((d) => d.stops);
  assert.deepEqual(placed.find((s) => s.slug === "d")?.warnings, ["hours_unknown"]);
});

test("reasons follow the language", () => {
  const c = catalog({ sights: [sight("a")] });
  const en = plan(c, prefs(), sights("a"), "en");
  const ru = plan(c, prefs(), sights("a"), "ru");
  assert.notEqual(en.days[0].stops[0].reason, ru.days[0].stops[0].reason);
  assert.deepEqual(en.layout, ru.layout);
  for (const key of ["picked", "festival", "rest", "restTitle"] as const) {
    assert.notEqual(reasons("en")[key], reasons("ru")[key], key);
    assert.notEqual(reasons("en")[key], reasons("uz")[key], key);
  }
});
