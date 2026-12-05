import { readFile } from "node:fs/promises";
import { parseAtms } from "./atm-data.ts";
import { ensureAtmIndexes } from "./atms.ts";
import { client, db } from "./db.ts";

// Checks the whole file before writing anything
const atms = parseAtms(await readFile(new URL("../data/atms.json", import.meta.url), "utf8"));

await ensureAtmIndexes(db);

// Adds ATMs whose slug isn't there yet and leaves existing ones alone, so edits made in the
// database survive a re-run. Only the atms collection is touched
const now = new Date();
const result = await db.collection("atms").bulkWrite(
  atms.map((atm) => ({
    updateOne: {
      filter: { slug: atm.slug },
      update: { $setOnInsert: { ...atm, created_at: now, updated_at: now } },
      upsert: true,
    },
  })),
);

console.log(
  `${db.databaseName}.atms: ${result.upsertedCount} added, ${atms.length - result.upsertedCount} already there`,
);
await client.close();
