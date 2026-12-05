import assert from "node:assert/strict";
import { test } from "node:test";
import { type ChatMessage, toHistory } from "./store.ts";

test("a photo-only turn becomes a note", () => {
  const messages: ChatMessage[] = [
    { id: "u", role: "user", text: "", attachment: { kind: "image", url: "blob:x" } },
  ];
  assert.deepEqual(toHistory(messages), [{ role: "user", text: "(sent a photo)" }]);
});

test("text and a PDF keep both", () => {
  const messages: ChatMessage[] = [
    {
      id: "u",
      role: "user",
      text: "Is this right?",
      attachment: { kind: "pdf", name: "ticket.pdf" },
    },
  ];
  assert.deepEqual(toHistory(messages), [
    { role: "user", text: "Is this right? (sent a PDF: ticket.pdf)" },
  ]);
});

test("failed replies are left out", () => {
  const messages: ChatMessage[] = [
    { id: "u", role: "user", text: "Hi" },
    { id: "g", role: "guide", reply: { text: "offline" }, failed: true },
  ];
  assert.deepEqual(toHistory(messages), [{ role: "user", text: "Hi" }]);
});
