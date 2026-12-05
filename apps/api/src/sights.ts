import type {
  Locale,
  NearbySight,
  NearbySightList,
  Sight,
  SightCategory,
  SightCategoryList,
  SightDetail,
  SightFeature,
  SightList,
  SightMap,
  SightModel3d,
} from "@namgo/shared";
import { Hono } from "hono";
import type { Db, Filter } from "mongodb";
import { localize, parseLocale, type Translatable } from "./i18n.ts";
import {
  badRequest,
  escapeRegex,
  pageMeta,
  type Query,
  readChoices,
  readFlag,
  readInteger,
  readList,
  readNumber,
  readPage,
  readSwitch,
  readText,
} from "./query.ts";

export const SIGHT_CATEGORIES: SightCategory[] = [
  "park",
  "historical",
  "religious",
  "museum",
  "culture",
  "market",
  "food",
  "sport",
  "archaeological",
  "pilgrimage",
  "wellness",
  "crafts",
  "nature",
  "event",
  "entertainment",
];

/**
 * How a 3D model is stored: a path such as "models/akhsikent.glb", which MODEL_BASE_URL turns
 * into a URL, so the files can move without touching the data. A stored url wins over the path
 */
export type SightModel3dDoc = Omit<SightModel3d, "url"> & { path: string; url?: string };

/** How a sight is stored: English in its own fields, Uzbek and Russian in translations, real dates */
export type SightDoc = Translatable<
  Omit<Sight, "created_at" | "updated_at" | "model3d"> & {
    created_at: Date;
    updated_at: Date;
    model3d?: SightModel3dDoc | null;
  },
  "name" | "description"
>;

/** The model as the API returns it: with a URL, and without fields only the database uses */
export function withModelUrl(
  model: SightModel3dDoc | null | undefined,
  modelBaseUrl: string,
): SightModel3d | undefined {
  if (!model) return undefined;
  const { path, url, format, size_bytes, triangles, heading_deg, scale } = model;
  const base = modelBaseUrl.endsWith("/") ? modelBaseUrl : `${modelBaseUrl}/`;
  return { url: url ?? base + path, format, size_bytes, triangles, heading_deg, scale };
}

/** One sight in one language, with its model's URL. JSON leaves model3d out when it is undefined */
function present<T extends SightDoc>(doc: T, lang: Locale, modelBaseUrl: string) {
  return { ...localize(doc, lang), model3d: withModelUrl(doc.model3d, modelBaseUrl) };
}

/** GeoJSON for map clients. Sights without a location are left out */
export function toFeatureCollection(
  docs: SightDoc[],
  lang: Locale,
  modelBaseUrl: string,
): SightMap {
  const features = docs.flatMap((doc): SightFeature[] => {
    if (doc.location?.type !== "Point") return [];
    const name = {
      en: doc.name,
      uz: doc.translations?.uz?.name ?? doc.name,
      ru: doc.translations?.ru?.name ?? doc.name,
    };
    return [
      {
        type: "Feature",
        id: doc.slug,
        geometry: doc.location,
        properties: {
          slug: doc.slug,
          title: name[lang],
          name,
          category: doc.category,
          district: doc.district,
          model3d: withModelUrl(doc.model3d, modelBaseUrl) ?? null,
        },
      },
    ];
  });
  return { type: "FeatureCollection", features };
}

/**
 * Created on the first request after a cold start, since Lambda has no separate startup step,
 * and by `npm run seed:sights`. createIndexes does nothing when the indexes already exist.
 * The 2dsphere index skips sights whose location is null.
 */
export const ensureSightIndexes = (db: Db) =>
  db
    .collection<SightDoc>("sights")
    .createIndexes([
      { key: { slug: 1 }, unique: true },
      { key: { category: 1, name: 1 } },
      { key: { district: 1 } },
      { key: { tags: 1 } },
      { key: { location: "2dsphere" } },
    ]);

const ACTIVE = { status: "active" } as const;

// Leaves out the translations map, and sources, which only the detail endpoint returns
const SUMMARY = { _id: 0, sources: 0 } as const;

/**
 * Matches the whole value whatever its case. People type Uzbek's oʻ and gʻ with any apostrophe,
 * or none, so each apostrophe in the input matches any apostrophe or none.
 */
function sameText(text: string) {
  const pattern = text
    .trim()
    .split(/[ʻʼ'‘’`]/)
    .map(escapeRegex)
    .join("[ʻʼ'‘’`]?");
  return { $regex: `^${pattern}$`, $options: "i" };
}

function listFilter(query: Query): Filter<SightDoc> {
  const filters: Filter<SightDoc>[] = [ACTIVE];

  const categories = readChoices(query, "category", SIGHT_CATEGORIES);
  if (categories) filters.push({ category: { $in: categories } });

  const district = readText(query, "district");
  if (district) filters.push({ district: sameText(district) });

  const city = readText(query, "city");
  if (city) filters.push({ city: sameText(city) });

  // Any of the tags. Tags are stored lowercase
  const tags = readList(query, "tag");
  if (tags) filters.push({ tags: { $in: tags.map((tag) => tag.toLowerCase()) } });

  // Searches every language, so a Russian name finds the place whatever lang asks for
  const q = readText(query, "q");
  if (q) {
    const match = { $regex: escapeRegex(q.trim()), $options: "i" };
    filters.push({
      $or: [
        { name: match },
        { "translations.uz.name": match },
        { "translations.ru.name": match },
        { tags: match },
      ],
    });
  }

  return { $and: filters };
}

const readLimit = (query: Query) => readInteger(query, "limit", 1, 100) ?? 20;

// Uzbek is written in Latin script, which the English collation orders correctly
const COLLATION: Record<Locale, string> = { en: "en", uz: "en", ru: "ru" };

/**
 * modelBaseUrl prefixes each model's path. The default "/" makes root-relative URLs, which the
 * browser loads from the website, where the .glb files are served
 */
export function sightRoutes(db: Db, modelBaseUrl = "/") {
  const app = new Hono();
  const sights = db.collection<SightDoc>("sights");

  // A failure here is logged, not thrown: lists and lookups still work without indexes
  let indexes: Promise<unknown> | undefined;
  app.use(async (_c, next) => {
    indexes ??= ensureSightIndexes(db).catch((error) => {
      console.error("Could not create the sights indexes", error);
    });
    await indexes;
    await next();
  });

  app.get("/", async (c) => {
    const query = c.req.query();
    const lang = parseLocale(query.lang);
    const filter = listFilter(query);
    const page = readPage(query);
    const limit = readLimit(query);

    // Sorted by the name in the requested language, falling back to English
    const sortName = lang === "en" ? "$name" : { $ifNull: [`$translations.${lang}.name`, "$name"] };
    const [docs, total] = await Promise.all([
      sights
        .aggregate<SightDoc>(
          [
            { $match: filter },
            { $addFields: { sort_name: sortName } },
            { $sort: { sort_name: 1, slug: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { ...SUMMARY, sort_name: 0 } },
          ],
          { collation: { locale: COLLATION[lang] } },
        )
        .toArray(),
      sights.countDocuments(filter),
    ]);

    c.header("Cache-Control", "public, max-age=300");
    return c.json<SightList>({
      data: docs.map((doc) => present(doc, lang, modelBaseUrl)) as unknown as SightList["data"],
      meta: { ...pageMeta(page, limit, total), lang },
    });
  });

  app.get("/categories", async (c) => {
    const counts = await sights
      .aggregate<{ _id: SightCategory; count: number }>([
        { $match: ACTIVE },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ])
      .toArray();
    const byCategory = new Map(counts.map(({ _id, count }) => [_id, count]));
    const data = SIGHT_CATEGORIES.map((value) => ({ value, count: byCategory.get(value) ?? 0 }));

    c.header("Cache-Control", "public, max-age=3600");
    return c.json<SightCategoryList>({
      data,
      meta: { total: data.reduce((sum, { count }) => sum + count, 0) },
    });
  });

  app.get("/near", async (c) => {
    const query = c.req.query();
    const lang = parseLocale(query.lang);
    const lat = readNumber(query, "lat", -90, 90) ?? badRequest("lat is required");
    const lng = readNumber(query, "lng", -180, 180) ?? badRequest("lng is required");
    const radius = readInteger(query, "radius", 1, 100_000) ?? 5000;
    const limit = readLimit(query);

    const filters: Filter<SightDoc>[] = [ACTIVE];
    const categories = readChoices(query, "category", SIGHT_CATEGORIES);
    if (categories) filters.push({ category: { $in: categories } });
    // Many points are only the town or village a place is in
    if (readFlag(query, "precise_only")) filters.push({ location_precise: true });

    // $geoNear is the aggregation form of $nearSphere: same 2dsphere search, plus the distance
    const docs = await sights
      .aggregate<SightDoc & { distance_m: number }>([
        {
          $geoNear: {
            near: { type: "Point", coordinates: [lng, lat] },
            distanceField: "distance_m",
            maxDistance: radius,
            query: { $and: filters },
            spherical: true,
          },
        },
        { $limit: limit },
        { $addFields: { distance_m: { $round: "$distance_m" } } },
        { $project: SUMMARY },
      ])
      .toArray();

    c.header("Cache-Control", "public, max-age=300");
    return c.json<NearbySightList>({
      data: docs.map((doc) => present(doc, lang, modelBaseUrl)) as unknown as NearbySight[],
      meta: { lat, lng, radius, count: docs.length, lang },
    });
  });

  // Every sight with a location, for map pins. Names come in every language, so a client can
  // switch language without asking again
  app.get("/map", async (c) => {
    const query = c.req.query();
    const lang = parseLocale(query.lang);
    const filters: Filter<SightDoc>[] = [ACTIVE, { location: { $ne: null } }];
    const categories = readChoices(query, "category", SIGHT_CATEGORIES);
    if (categories) filters.push({ category: { $in: categories } });
    if (readSwitch(query, "has_model")) filters.push({ model3d: { $type: "object" } });

    const docs = await sights
      .find({ $and: filters }, { projection: SUMMARY })
      .sort({ slug: 1 })
      .limit(1000)
      .toArray();

    c.header("Cache-Control", "public, max-age=300");
    return c.body(JSON.stringify(toFeatureCollection(docs, lang, modelBaseUrl)), 200, {
      "Content-Type": "application/geo+json",
    });
  });

  // Keep last, or it would catch /near, /categories and /map
  app.get("/:slug", async (c) => {
    const lang = parseLocale(c.req.query("lang"));
    const doc = await sights.findOne(
      { slug: c.req.param("slug"), ...ACTIVE },
      { projection: { _id: 0 } },
    );
    if (!doc) return c.json({ error: "Sight not found" }, 404);

    c.header("Cache-Control", "public, max-age=300");
    return c.json<SightDetail>({
      data: present(doc, lang, modelBaseUrl) as unknown as Sight,
      meta: { lang },
    });
  });

  return app;
}
