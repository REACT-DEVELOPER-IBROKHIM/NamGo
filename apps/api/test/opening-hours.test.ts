import assert from "node:assert/strict";
import { test } from "node:test";
import type { DayHours, OpeningHours } from "@namgo/shared";
import { fromMinutes, isOpenAt, isOpenDuring, toMinutes, weekdayOf } from "../src/opening-hours.ts";

// 2026-12-07 is a Monday
const days = { mon: 7, tue: 8, wed: 9, thu: 10, fri: 11, sat: 12, sun: 13 };

/** A moment given as Tashkent wall-clock time, which is UTC+5 */
function tashkent(day: keyof typeof days, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(Date.UTC(2026, 11, days[day], hours - 5, minutes));
}

function week(hours: DayHours | null, changes: Partial<OpeningHours> = {}): OpeningHours {
  return {
    mon: hours,
    tue: hours,
    wed: hours,
    thu: hours,
    fri: hours,
    sat: hours,
    sun: hours,
    ...changes,
  };
}

test("isOpenAt returns null when the hours are unknown", () => {
  assert.equal(isOpenAt(null, tashkent("mon", "12:00")), null);
});

test("isOpenAt is open from opening time up to, but not at, closing time", () => {
  const hours = week({ open: "10:00", close: "22:00" });
  const cases: [time: string, open: boolean][] = [
    ["09:59", false],
    ["10:00", true],
    ["21:59", true],
    ["22:00", false],
    ["23:30", false],
  ];
  for (const [time, open] of cases) {
    assert.equal(isOpenAt(hours, tashkent("wed", time)), open, time);
  }
});

test("isOpenAt uses Tashkent time, not the server's or UTC", () => {
  const hours = week(null, { mon: { open: "00:00", close: "06:00" } });
  // Monday 01:30 in Tashkent is still Sunday 20:30 in UTC
  const at = tashkent("mon", "01:30");
  assert.equal(at.getUTCDay(), 0);
  assert.equal(isOpenAt(hours, at), true);
});

test("isOpenAt follows hours that run past midnight", () => {
  const hours = week({ open: "09:00", close: "03:00" });
  const cases: [time: string, open: boolean][] = [
    ["01:30", true],
    ["02:59", true],
    ["03:00", false],
    ["08:59", false],
    ["09:00", true],
    ["23:59", true],
  ];
  for (const [time, open] of cases) {
    assert.equal(isOpenAt(hours, tashkent("thu", time)), open, time);
  }
});

test("isOpenAt only lets yesterday's late hours spill into today", () => {
  // Open late on Friday only, closed all Saturday
  const hours = week(null, { fri: { open: "18:00", close: "02:00" } });
  assert.equal(isOpenAt(hours, tashkent("sat", "01:30")), true);
  assert.equal(isOpenAt(hours, tashkent("sat", "02:00")), false);
  // Thursday is closed, so early Friday is too
  assert.equal(isOpenAt(hours, tashkent("fri", "01:30")), false);
  // Sunday wraps into Monday across the week boundary
  const sunday = week(null, { sun: { open: "20:00", close: "01:00" } });
  assert.equal(isOpenAt(sunday, tashkent("mon", "00:30")), true);
});

test("isOpenAt treats a 24:00 close as the end of the day", () => {
  const hours = week(null, { tue: { open: "08:00", close: "24:00" } });
  assert.equal(isOpenAt(hours, tashkent("tue", "23:59")), true);
  assert.equal(isOpenAt(hours, tashkent("wed", "00:00")), false);
  assert.equal(isOpenAt(hours, tashkent("tue", "07:59")), false);
});

test("isOpenAt is always open for 00:00 to 24:00", () => {
  const hours = week({ open: "00:00", close: "24:00" });
  for (const time of ["00:00", "03:15", "12:00", "23:59"]) {
    assert.equal(isOpenAt(hours, tashkent("sun", time)), true, time);
  }
});

test("isOpenAt is closed all of a closed day", () => {
  const hours = week({ open: "10:00", close: "22:00" }, { sun: null });
  for (const time of ["00:00", "12:00", "21:00"]) {
    assert.equal(isOpenAt(hours, tashkent("sun", time)), false, time);
  }
});

test("weekdayOf works out the weekday from the date string", () => {
  assert.equal(weekdayOf("2026-12-07"), "mon");
  assert.equal(weekdayOf("2026-12-13"), "sun");
});

test("fromMinutes and toMinutes convert between minutes and HH:MM", () => {
  assert.equal(fromMinutes(570), "09:30");
  assert.equal(fromMinutes(1440), "24:00");
  assert.equal(toMinutes("18:30"), 1110);
});

test("isOpenDuring needs the whole visit to fall inside opening hours", () => {
  const hours = week({ open: "09:00", close: "18:00" });
  assert.equal(isOpenDuring(hours, "2026-12-07", toMinutes("09:00"), 60), true);
  // It would close mid-visit
  assert.equal(isOpenDuring(hours, "2026-12-07", toMinutes("17:30"), 60), false);
  assert.equal(isOpenDuring(hours, "2026-12-07", toMinutes("08:30"), 60), false);
  // Ending exactly at closing time is fine
  assert.equal(isOpenDuring(hours, "2026-12-07", toMinutes("17:00"), 60), true);
});

test("isOpenDuring is false on a closed day", () => {
  const hours = week({ open: "09:00", close: "18:00" }, { mon: null });
  assert.equal(isOpenDuring(hours, "2026-12-07", 600, 60), false);
});

test("isOpenDuring follows hours that run past midnight", () => {
  const hours = week({ open: "18:00", close: "02:00" });
  assert.equal(isOpenDuring(hours, "2026-12-07", toMinutes("23:30"), 60), true);
});

test("isOpenDuring returns null when the hours are unknown", () => {
  assert.equal(isOpenDuring(null, "2026-12-07", 600, 60), null);
});
