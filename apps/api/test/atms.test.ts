import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, beforeEach, test } from "node:test";
import type { Atm, AtmList } from "@namgo/shared";
import { createApp } from "../src/app.ts";
import { parseAtms } from "../src/atm-data.ts";
import type { AtmDoc } from "../src/atms.ts";
import { client } from "../src/db.ts";
import type { AskGuide } from "../src/guide.ts";

// Test files run in parallel, so each one needs its own database
const db = client.db("namgo_test_atms");

const noGuide: AskGuide = async () => {
  throw new Error("not used");
};
const app = createApp(db, noGuide);

const valid: Atm = {
  slug: "test-bank-1",
  bank: "Test Bank",
  location: { type: "Point", coordinates: [71.647, 40.997] },
  opening_hours: null,
  phone: null,
  source: "https://www.openstreetmap.org/node/1",
};

const created = new Date("2026-12-05T10:00:00Z");
const doc = (atm: Partial<Atm>): AtmDoc => ({
  ...valid,
  ...atm,
  created_at: created,
  updated_at: created,
});

/** The problems parseAtms reports for these ATMs, or none */
function problems(atms: unknown[]) {
  try {
    parseAtms(JSON.stringify(atms));
    return [];
  } catch (error) {
    return (error as Error).message.split("\n").slice(1);
  }
}

beforeEach(async () => {
  await db.collection("atms").deleteMany({});
});

after(async () => {
  await db.dropDatabase();
  await client.close();
});

test("GET /atms returns every ATM sorted by bank, without storage fields", async () => {
  await db
    .collection<AtmDoc>("atms")
    .insertMany([
      doc({ slug: "sqb-1", bank: "SQB" }),
      doc({ slug: "avo-2", bank: "AVO" }),
      doc({ slug: "avo-1", bank: "AVO" }),
    ]);

  const res = await app.request("/atms");
  assert.equal(res.status, 200);
  const body = (await res.json()) as AtmList;
  assert.deepEqual(
    body.data.map(({ slug }) => slug),
    ["avo-1", "avo-2", "sqb-1"],
  );
  assert.equal(body.meta.total, 3);
  assert.deepEqual(body.data[0], { ...valid, slug: "avo-1", bank: "AVO" });
});

test("GET /atms returns an empty list before the seed", async () => {
  const res = await app.request("/atms");
  assert.deepEqual(await res.json(), { data: [], meta: { total: 0 } });
});

test("data/atms.json holds 10 valid ATMs", async () => {
  const file = await readFile(new URL("../data/atms.json", import.meta.url), "utf8");
  assert.equal(parseAtms(file).length, 10);
});

test("parseAtms accepts hours past midnight, until midnight and days off", () => {
  const day = { open: "09:00", close: "02:00" };
  const opening_hours = {
    mon: day,
    tue: day,
    wed: day,
    thu: day,
    fri: { open: "00:00", close: "24:00" },
    sat: day,
    sun: null,
  };
  assert.deepEqual(problems([{ ...valid, opening_hours }]), []);
});

test("parseAtms lists every problem", () => {
  assert.deepEqual(
    problems([
      {
        ...valid,
        bank: " ",
        location: { type: "Point", coordinates: [69.24, 41.3] },
        opening_hours: { mon: { open: "9:00", close: "18:00" } },
        source: "https://example.com",
        extra: 1,
      },
      { ...valid, slug: "Test Bank" },
      valid,
      valid,
    ]),
    [
      "test-bank-1: extra: unknown field",
      "test-bank-1: bank: required",
      "test-bank-1: location: a [lng, lat] Point in Namangan",
      "test-bank-1: opening_hours: open and close for every weekday, or null",
      "test-bank-1: source: an OpenStreetMap URL",
      "Test Bank: slug: lowercase-hyphenated",
      "test-bank-1: slug: used more than once",
      "test-bank-1: slug: used more than once",
    ],
  );
});
