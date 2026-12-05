import { readFile } from "node:fs/promises";
import { client, db } from "./db.ts";
import { parseSights } from "./sight-data.ts";
import { ensureSightIndexes } from "./sights.ts";

// Checks the whole file before writing anything
const sights = parseSights(await readFile(new URL("../data/sights.json", import.meta.url), "utf8"));

await ensureSightIndexes(db);

// Adds sights whose slug isn't there yet and leaves existing ones alone, so edits made in the
// database survive a re-run. Only the sights collection is touched
const now = new Date();
const result = await db.collection("sights").bulkWrite(
  sights.map((sight) => ({
    updateOne: {
      filter: { slug: sight.slug },
      update: { $setOnInsert: { ...sight, created_at: now, updated_at: now } },
      upsert: true,
    },
  })),
);

console.log(
  `${db.databaseName}.sights: ${result.upsertedCount} added, ${sights.length - result.upsertedCount} already there`,
);
await client.close();
