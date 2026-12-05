import assert from "node:assert/strict";
import { test } from "node:test";
import type { OpeningHours } from "@namgo/shared";
import { CITY_CENTRE } from "../src/planner/constants.ts";
import { hoursAllow, scheduleDay, type Visit } from "../src/planner/timeline.ts";
import { everyDay, prefs } from "./fixtures/trip.ts";

// The sights API has no structured hours yet, so `sightHours` always gives null and arrange
// never reaches this code with real hours. These tests feed the timeline hand-built visits.

const MONDAY = "2026-12-07";
const TUESDAY = "2026-12-08";

function visit(slug: string, hours: OpeningHours | null): Visit {
  return {
    pick: { kind: "sight", slug },
    kind: "sight",
    slug,
    title: slug,
    reason: "",
    minutes: 60,
    location: CITY_CENTRE,
    hours,
    runsOn: () => true,
    cost: null,
  };
}

const starts = (placed: { visit: Visit; start: number }[]) =>
  placed.map((p) => [p.visit.slug, p.start]);

test("a visit closed on the day's weekday fails that day and fits the next", () => {
  const museum = visit("museum", { ...everyDay({ open: "09:00", close: "18:00" }), mon: null });
  const monday = scheduleDay(MONDAY, [museum], [], prefs());
  assert.deepEqual(monday.placed, []);
  assert.deepEqual(monday.failed, [museum]);
  assert.equal(hoursAllow(museum, MONDAY, prefs()), false);

  const tuesday = scheduleDay(TUESDAY, [museum], [], prefs());
  assert.deepEqual(starts(tuesday.placed), [["museum", 9 * 60 + 30]]);
  // Known hours carry no warning
  assert.deepEqual(tuesday.placed[0].warnings, []);
  assert.equal(hoursAllow(museum, TUESDAY, prefs()), true);
});

test("a visit that opens at 11:00 starts at 11:00", () => {
  const late = visit("late", everyDay({ open: "11:00", close: "18:00" }));
  const { placed, failed } = scheduleDay(MONDAY, [late], [], prefs());
  assert.deepEqual(failed, []);
  assert.deepEqual(starts(placed), [["late", 11 * 60]]);
  assert.equal(hoursAllow(late, MONDAY, prefs()), true);
});

test("a visit that would close partway through is not placed then", () => {
  const first = visit("first", null);
  // Open until 11:00: after first (09:30–10:30) it would run to 11:30
  const brief = visit("brief", everyDay({ open: "09:00", close: "11:00" }));
  const { placed, failed } = scheduleDay(MONDAY, [first, brief], [], prefs());
  assert.deepEqual(starts(placed), [["first", 9 * 60 + 30]]);
  assert.deepEqual(failed, [brief]);
  // On an empty day it fits at 09:30
  assert.equal(hoursAllow(brief, MONDAY, prefs()), true);

  const tooShort = visit("short", everyDay({ open: "09:00", close: "09:45" }));
  assert.equal(hoursAllow(tooShort, MONDAY, prefs()), false);
});

test("hours that run past midnight open the evening", () => {
  const night = visit("night", everyDay({ open: "18:00", close: "02:00" }));
  const busy = prefs({ pace: "busy" });
  const { placed, failed } = scheduleDay(MONDAY, [night], [], busy);
  assert.deepEqual(failed, []);
  assert.deepEqual(starts(placed), [["night", 18 * 60]]);
  assert.equal(hoursAllow(night, MONDAY, busy), true);

  // A relaxed day ends at 18:00, before it opens
  assert.equal(hoursAllow(night, MONDAY, prefs({ pace: "relaxed" })), false);
});
