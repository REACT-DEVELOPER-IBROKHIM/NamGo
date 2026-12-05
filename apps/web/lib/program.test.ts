import assert from "node:assert/strict";
import { test } from "node:test";
import { festivalDays, layoutProgram, pickDay, sessionStatus } from "./program.ts";

const item = (id: string, isHighlight = false) => ({ id, isHighlight });
const shape = (blocks: ReturnType<typeof layoutProgram<{ id: string; isHighlight: boolean }>>) =>
  blocks.map((b) => `${b.kind}:${b.items.map((i) => i.id).join("")}`);

test("festivalDays lists every date, both ends included, across a month change", () => {
  assert.deepEqual(festivalDays("2026-05-30", "2026-06-02"), [
    "2026-05-30",
    "2026-05-31",
    "2026-06-01",
    "2026-06-02",
  ]);
});

test("pickDay prefers the asked-for day, then today, then the first day", () => {
  const days = ["2026-05-24", "2026-05-25", "2026-05-26"];
  assert.equal(pickDay(days, "2026-05-26", "2026-05-25"), "2026-05-26");
  assert.equal(pickDay(days, "2027-01-01", "2026-05-25"), "2026-05-25");
  assert.equal(pickDay(days, undefined, "2026-12-05"), "2026-05-24");
});

test("layoutProgram gives each highlight its own hero and keeps time order", () => {
  const items = [item("a"), item("B", true), item("c"), item("d")];
  assert.deepEqual(shape(layoutProgram(items)), ["wide:a", "hero:B", "duo:cd"]);
});

test("layoutProgram packs a long run into trios and duos, never leaving a hole", () => {
  const items = ["a", "b", "c", "d", "e", "f", "g"].map((id) => item(id));
  const blocks = layoutProgram(items);
  assert.deepEqual(shape(blocks), ["trio:abc", "duo:de", "duo:fg"]);
  assert.equal(blocks.flatMap((b) => b.items).length, items.length);
});

test("layoutProgram mirrors every other trio", () => {
  const items = Array.from({ length: 8 }, (_, i) => item(String(i)));
  const trios = layoutProgram(items).filter((b) => b.kind === "trio");
  assert.deepEqual(
    trios.map((b) => b.kind === "trio" && b.mirrored),
    [false, true],
  );
});

test("sessionStatus only marks today's sessions, so browsing another day looks normal", () => {
  const session = { date: "2026-06-04", startTime: "16:00", endTime: "17:00" };
  assert.equal(sessionStatus(session, { date: "2026-06-04", time: "16:30" }), "now");
  assert.equal(sessionStatus(session, { date: "2026-06-04", time: "17:00" }), "past");
  assert.equal(sessionStatus(session, { date: "2026-06-04", time: "15:59" }), "upcoming");
  assert.equal(sessionStatus(session, { date: "2026-06-05", time: "09:00" }), "upcoming");
  assert.equal(sessionStatus(session, { date: "2026-06-03", time: "16:30" }), "upcoming");
});
