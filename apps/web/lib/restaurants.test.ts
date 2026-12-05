import assert from "node:assert/strict";
import { test } from "node:test";
import type { OpeningHours, Restaurant } from "@namgo/shared";
import { formatSpend, hoursToday } from "./restaurants.ts";

const weekdays = { open: "09:00", close: "03:00" };
const hours: OpeningHours = {
  mon: { open: "00:00", close: "24:00" },
  tue: { open: "08:00", close: "24:00" },
  wed: weekdays,
  thu: weekdays,
  fri: weekdays,
  sat: weekdays,
  sun: null,
};

test("hoursToday reads the day in Namangan, not UTC", () => {
  // Tuesday 01:30 in Namangan is still Monday 20:30 in UTC
  assert.equal(hoursToday(hours, new Date("2026-12-07T20:30:00Z")), "08:00–00:00");
  assert.equal(hoursToday(hours, new Date("2026-12-07T18:00:00Z")), "always");
});

test("hoursToday shows the hours, a day off, or nothing when unknown", () => {
  // Wednesday and Sunday noon in Namangan
  assert.equal(hoursToday(hours, new Date("2026-12-09T07:00:00Z")), "09:00–03:00");
  assert.equal(hoursToday(hours, new Date("2026-12-13T07:00:00Z")), "closed");
  assert.equal(hoursToday(null), null);
});

test("formatSpend shortens the spend per person", () => {
  const price = (min: number | null, max: number | null): Restaurant["price"] => ({
    currency: "UZS",
    per: "person",
    min,
    max,
    label: null,
    source: "google",
  });
  assert.equal(formatSpend(price(200_000, 250_000)), "200K–250K UZS");
  assert.equal(formatSpend(price(null, 50_000)), "< 50K UZS");
  assert.equal(formatSpend(price(100_000, 100_000)), "100K UZS");
  assert.equal(formatSpend(price(null, null)), null);
});
