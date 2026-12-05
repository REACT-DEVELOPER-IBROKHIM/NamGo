import assert from "node:assert/strict";
import { test } from "node:test";
import { pdfFits } from "./attachments.ts";

test("a PDF fits only if its base64 stays within the API's 4,000,000 characters", () => {
  assert.equal(pdfFits(3_000_000), true);
  assert.equal(pdfFits(3_000_001), false);
  assert.equal(pdfFits(3 * 1024 * 1024), false);
});
