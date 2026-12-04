import assert from "node:assert/strict";
import { test } from "node:test";
import { guideMood, HAPPY_MS } from "./mood.ts";
import type { ChatMessage } from "./store.ts";

const reply = (extra: Partial<Extract<ChatMessage, { role: "guide" }>> = {}): ChatMessage => ({
  id: "g",
  role: "guide",
  reply: { text: "ok" },
  ...extra,
});

test("idle with nothing going on", () => {
  assert.equal(guideMood({ pending: false, hasDraft: false }, 0), "idle");
});

test("thinking beats listening", () => {
  assert.equal(guideMood({ pending: true, hasDraft: true }, 0), "thinking");
});

test("listening while drafting", () => {
  assert.equal(guideMood({ pending: false, hasDraft: true }, 0), "listening");
});

test("happy right after a reply, idle after HAPPY_MS", () => {
  const input = { pending: false, hasDraft: false, last: reply(), lastReplyAt: 1000 };
  assert.equal(guideMood(input, 1000 + HAPPY_MS - 1), "happy");
  assert.equal(guideMood(input, 1000 + HAPPY_MS), "idle");
});

test("serious for contacts and stays serious", () => {
  const last = reply({
    reply: { text: "call", card: { kind: "contacts", title: "t", contacts: [] } },
  });
  assert.equal(
    guideMood({ pending: false, hasDraft: false, last, lastReplyAt: 0 }, 1e9),
    "serious",
  );
});

test("failed reply is never happy", () => {
  const last = reply({ failed: true, reply: { text: "offline" } });
  assert.equal(
    guideMood({ pending: false, hasDraft: false, last, lastReplyAt: 1000 }, 1001),
    "idle",
  );
});

test("only a guide reply can be happy", () => {
  const last: ChatMessage = { id: "u", role: "user", text: "hi" };
  assert.equal(
    guideMood({ pending: false, hasDraft: false, last, lastReplyAt: 1000 }, 1001),
    "idle",
  );
});

test("serious beats listening, so an emergency answer never gets a smile", () => {
  const last = reply({
    reply: { text: "call", card: { kind: "contacts", title: "t", contacts: [] } },
  });
  assert.equal(guideMood({ pending: false, hasDraft: true, last, lastReplyAt: 0 }, 1), "serious");
});
