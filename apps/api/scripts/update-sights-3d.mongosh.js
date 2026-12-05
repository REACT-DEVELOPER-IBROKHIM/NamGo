// Adds 3D models to namgo.sights and moves five landmarks to their OpenStreetMap points.
// Safe to re-run: it never resets a model's heading_deg or scale, so turning a facade to its
// street in the database survives a second run. Only updated_at changes then.
//
//   mongosh "$MONGODB_URI" --file apps/api/scripts/update-sights-3d.mongosh.js
//
// The connection string picks the server. The database is namgo, or NAMGO_DB when set, so an
// Atlas string without a database name can't write to "test" by mistake.
// Model files are referenced by path. The API turns model3d.path into a URL with MODEL_BASE_URL.

const sights = db.getSiblingDB(process.env.NAMGO_DB || "namgo").sights;

const model = (file, size_bytes, triangles) => ({
  path: `models/${file}.glb`,
  format: "glb",
  size_bytes,
  triangles,
});
const point = (lng, lat) => ({ type: "Point", coordinates: [lng, lat] });
const osm = (lng, lat) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}`;

// The theatre is new. Added only when missing; the update below gives it its point and model
const theatre = {
  slug: "navoi-music-drama-theatre",
  name: "Alisher Navoi Theatre of Musical Drama and Comedy",
  description:
    "Namangan Regional Theatre of Musical Drama and Comedy, named after Alisher Navoi: the city's main theatre, staging musical dramas and comedies.",
  translations: {
    uz: {
      name: "Alisher Navoiy nomidagi musiqali drama va komediya teatri",
      description:
        "Alisher Navoiy nomidagi Namangan viloyat musiqali drama va komediya teatri: shaharning asosiy teatri, musiqali drama va komediya spektakllari qoʻyiladi.",
    },
    ru: {
      name: "Театр музыкальной драмы и комедии им. Алишера Навои",
      description:
        "Наманганский областной театр музыкальной драмы и комедии имени Алишера Навои: главный театр города, где ставят музыкальные драмы и комедии.",
    },
  },
  category: "culture",
  tags: ["theatre", "performing-arts"],
  city: "Namangan",
  district: "Namangan city",
  region: "Namangan Region",
  address: "Usmon Nosir koʻchasi, 2, Namangan",
  opening_hours: null,
  entry_fee: null,
  status: "active",
  source_type: "web_research",
};
const added = sights.updateOne(
  { slug: theatre.slug },
  { $setOnInsert: { ...theatre, sources: [], created_at: new Date(), updated_at: new Date() } },
  { upsert: true },
);
print(`${theatre.slug}: ${added.upsertedCount ? "added" : "already there"}`);

// Slugs as in apps/api/data/sights.json. Model files keep the names they came with
const landmarks = [
  {
    slug: "mulla-kyrgyz-madrasah",
    lng: 71.6811578,
    lat: 41.0025607,
    model: model("mulla-kirgiz-madrasah", 231488, 3120),
  },
  {
    slug: "khoja-amin-kabri-mausoleum",
    lng: 71.6843936,
    lat: 40.9991282,
    model: model("khoja-amin-mausoleum", 80564, 1044),
  },
  {
    slug: "ota-valikhon-tura-mosque",
    lng: 71.6902069,
    lat: 41.0057559,
    model: model("ota-valikhon-tura-mosque", 233848, 3154),
    address: "Uychi koʻchasi, Sumalak MFY, Namangan",
  },
  { slug: "akhsikent", lng: 71.4523497, lat: 40.8867156, model: model("akhsikent", 95428, 1260) },
  {
    slug: "navoi-music-drama-theatre",
    lng: 71.676425,
    lat: 41.0008878,
    model: model("navoi-music-drama-theatre", 346052, 4704),
    sources: ["https://centrum-air.com/en/blogs/you-are-in-the-heart-of-namangan"],
  },
];

for (const { slug, lng, lat, model, address, sources = [] } of landmarks) {
  const result = sights.updateOne({ slug }, [
    {
      $set: {
        location: { $literal: point(lng, lat) },
        location_precise: true,
        // Keeps a heading or scale already tuned in the database
        model3d: {
          $mergeObjects: [
            { heading_deg: 0, scale: 1 },
            { heading_deg: "$model3d.heading_deg", scale: "$model3d.scale" },
            { $literal: model },
          ],
        },
        // Only fills an address no source gave
        address: address ? { $ifNull: ["$address", address] } : "$address",
        // Adds the OpenStreetMap point, which the map data's licence asks to credit
        sources: {
          $concatArrays: [
            { $ifNull: ["$sources", []] },
            {
              $filter: {
                input: { $literal: [...sources, osm(lng, lat)] },
                cond: { $not: { $in: ["$$this", { $ifNull: ["$sources", []] }] } },
              },
            },
          ],
        },
        updated_at: "$$NOW",
      },
    },
  ]);
  print(`${slug}: ${result.matchedCount ? "updated" : "NOT FOUND, run npm run seed:sights first"}`);
}

// Known only from a photo, so it has no location and the map leaves it out until one is set
const humo = sights.updateOne(
  { slug: "humo-monument" },
  {
    $setOnInsert: {
      slug: "humo-monument",
      name: "Humo Monument",
      description:
        "A modern city landmark: a blue glass column crowned by the golden Humo bird, ringed by a band in the national flag colours and held by four slanted white legs, in a landscaped roundabout.",
      translations: {
        uz: {
          name: "Humo monumenti",
          description:
            "Zamonaviy shahar ramzi: tepasida oltin Humo qushi boʻlgan koʻk shisha ustun, bayroq ranglaridagi halqa va toʻrtta qiya oq tayanch.",
        },
        ru: {
          name: "Монумент Хумо",
          description:
            "Современный символ города: синяя стеклянная колонна с золотой птицей Хумо, кольцо в цветах флага и четыре наклонные белые опоры.",
        },
      },
      category: "culture",
      tags: ["monument", "modern", "humo"],
      city: "Namangan",
      district: "Namangan city",
      region: "Namangan Region",
      address: null,
      location: null,
      location_precise: false,
      opening_hours: null,
      entry_fee: "Free",
      sources: [],
      status: "active",
      source_type: "user_input",
      model3d: { ...model("humo-monument", 299036, 4046), heading_deg: 0, scale: 1 },
      created_at: new Date(),
      updated_at: new Date(),
    },
  },
  { upsert: true },
);
print(`humo-monument: ${humo.upsertedCount ? "added" : "already there"}`);
print(`sights with 3D models: ${sights.countDocuments({ model3d: { $type: "object" } })}`);
