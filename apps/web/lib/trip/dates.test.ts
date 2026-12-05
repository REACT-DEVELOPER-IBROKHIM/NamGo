import assert from "node:assert/strict";
import { test } from "node:test";
import type { TripTemplate } from "@namgo/shared";
import { addDays, copyStart, overlaps, tripEnd, visibleTemplates } from "./dates.ts";

test("addDays crosses a year end", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("tripEnd is the last day, inclusive", () => {
  assert.equal(tripEnd("2026-12-05", 1), "2026-12-05");
  assert.equal(tripEnd("2026-12-05", 3), "2026-12-07");
});

test("overlaps is inclusive", () => {
  assert.equal(overlaps("2026-01-01", "2026-01-05", "2026-01-05", "2026-01-09"), true);
  assert.equal(overlaps("2026-01-01", "2026-01-04", "2026-01-05", "2026-01-09"), false);
  assert.equal(overlaps("2026-01-06", "2026-01-09", "2026-01-01", "2026-01-05"), false);
});

const template = (slug: string, rank: number, festival: boolean): TripTemplate => ({
  slug,
  title: slug,
  description: "",
  rank,
  festival,
  picks: [],
  prefs: {},
});

test("festival templates need a featured event over the trip", () => {
  const templates = [template("a", 1, true), template("b", 2, false)];
  const events = [
    { slug: "flowers", isFeatured: true, startDate: "2026-05-24", endDate: "2026-07-12" },
    { slug: "concerts", isFeatured: false, startDate: "2026-12-01", endDate: "2026-12-31" },
  ];
  assert.deepEqual(
    visibleTemplates(templates, events, "2026-06-01", 2).map((t) => t.slug),
    ["a", "b"],
  );
  assert.deepEqual(
    visibleTemplates(templates, events, "2026-12-05", 2).map((t) => t.slug),
    ["b"],
  );
});

test("copyStart never starts in the past", () => {
  assert.equal(copyStart("2026-01-10", "2026-12-05"), "2026-12-05");
  assert.equal(copyStart("2026-12-20", "2026-12-05"), "2026-12-20");
});

test("a festival template follows the events it picks, not any featured event", () => {
  const flowers = {
    ...template("flowers-day", 1, true),
    picks: [{ kind: "event" as const, slug: "flowers" }],
  };
  const winter = {
    ...template("winter-day", 2, true),
    picks: [{ kind: "event" as const, slug: "winter" }],
  };
  const events = [
    { slug: "flowers", isFeatured: true, startDate: "2026-05-24", endDate: "2026-07-12" },
    { slug: "winter", isFeatured: true, startDate: "2026-12-01", endDate: "2027-01-15" },
  ];
  assert.deepEqual(
    visibleTemplates([flowers, winter], events, "2026-12-05", 1).map((t) => t.slug),
    ["winter-day"],
  );
  assert.deepEqual(
    visibleTemplates([flowers, winter], events, "2026-06-01", 1).map((t) => t.slug),
    ["flowers-day"],
  );
});
