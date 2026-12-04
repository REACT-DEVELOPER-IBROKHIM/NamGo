import type { Place } from "@namgo/shared";
import { client, db } from "./db.ts";

const places: Place[] = [
  {
    slug: "babur-park",
    name: "Babur Park",
    description: "Shaded city park named after Zahiriddin Muhammad Babur.",
  },
  {
    slug: "khoja-amin-mausoleum",
    name: "Khoja Amin Mausoleum",
    description: "Historic mausoleum known for its carved terracotta facade.",
  },
  {
    slug: "mulla-kirgiz-madrasah",
    name: "Mulla Kirgiz Madrasah",
    description: "Early 20th-century madrasah with a tiled portal.",
  },
];

// Only adds missing places, so it never overwrites edited data.
for (const place of places) {
  await db
    .collection<Place>("places")
    .updateOne({ slug: place.slug }, { $setOnInsert: place }, { upsert: true });
}
await client.close();
