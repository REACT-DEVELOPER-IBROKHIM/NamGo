import assert from "node:assert/strict";
import { test } from "node:test";
import { tabKeyTarget } from "./tab-keys.ts";

test("tabKeyTarget moves within the row and ignores other keys", () => {
  assert.equal(tabKeyTarget("ArrowRight", 2, 2), 2);
  assert.equal(tabKeyTarget("ArrowLeft", 0, 2), 0);
  assert.equal(tabKeyTarget("ArrowRight", 0, 2), 1);
  assert.equal(tabKeyTarget("End", 0, 4), 4);
  assert.equal(tabKeyTarget("Enter", 1, 4), null);
});
