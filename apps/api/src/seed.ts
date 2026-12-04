import type { CityEvent, Place, TrendingItem } from "@namgo/shared";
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

// Only the festival itself is verified (Context.md §6); every other entry is demo data
const events: CityEvent[] = [
  {
    slug: "flower-festival-2026",
    title: "65th International Flower Festival",
    category: "festival",
    isFeatured: true,
    edition: 65,
    startDate: "2026-05-24",
    endDate: "2026-07-12",
    venueName: "Babur Park",
    description:
      "Namangan, the City of Flowers, has held its flower festival since 1961. The 2026 edition brought more than 150 cultural, educational and sports events to Babur Park and the surrounding area.",
    source: "verified",
  },
  {
    slug: "opening-car-parade-2026",
    title: "Opening car parade",
    category: "other",
    isFeatured: false,
    startDate: "2026-05-24",
    endDate: "2026-05-24",
    venueName: "City streets",
    description: "Decorated cars open the festival with a parade through the city.",
    source: "demo",
  },
  {
    slug: "evening-concerts-2026",
    title: "Evening concerts",
    category: "concert",
    isFeatured: false,
    startDate: "2026-06-01",
    endDate: "2026-07-12",
    venueName: "Babur Park",
    description: "Open-air concerts in the park after sunset.",
    source: "demo",
  },
  {
    slug: "fashion-week-2026",
    title: "Fashion Week 2026",
    category: "exhibition",
    isFeatured: false,
    startDate: "2026-06-08",
    endDate: "2026-06-14",
    venueName: "Festival grounds",
    description: "Designers show new collections as part of the festival program.",
    source: "demo",
  },
  {
    slug: "flower-photo-walk-2026",
    title: "Flower photo walk",
    category: "other",
    isFeatured: false,
    startDate: "2026-06-20",
    endDate: "2026-06-21",
    venueName: "Festival grounds",
    description: "A guided walk past the biggest flower compositions, camera in hand.",
    source: "demo",
  },
];

const trending: TrendingItem[] = [
  {
    slug: "wedding-plov",
    dish: "Wedding plov",
    placeName: "Demo Plov House",
    label: "Hot this week",
    rank: 1,
    source: "demo",
  },
  {
    slug: "tandir-somsa",
    dish: "Tandir somsa",
    placeName: "Demo Tandir Bakery",
    label: "Most saved",
    rank: 2,
    source: "demo",
  },
  {
    slug: "kazan-kabob",
    dish: "Kazan kabob",
    placeName: "Demo Kabob Yard",
    label: "Rising",
    rank: 3,
    source: "demo",
  },
];

// Only adds missing documents, so it never overwrites edited data
async function insertMissing<T extends { slug: string }>(name: string, docs: T[]) {
  for (const doc of docs) {
    await db
      .collection(name)
      .updateOne({ slug: doc.slug }, { $setOnInsert: doc }, { upsert: true });
  }
}

await insertMissing("places", places);
await insertMissing("events", events);
await insertMissing("trending", trending);
await client.close();
