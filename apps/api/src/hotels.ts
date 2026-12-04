import type { Hotel, HotelFilters, HotelList, HotelType, NearbyHotel } from "@namgo/shared";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { Db, Filter } from "mongodb";

type Query = Record<string, string>;

const TYPES: HotelType[] = [
  "hotel",
  "hostel",
  "resort",
  "bed_and_breakfast",
  "serviced_accommodation",
  "apartment_hotel",
];

const SORT_FIELDS = new Map([
  ["rating", "rating.average"],
  ["price", "price.min"],
  ["reviews", "rating.total_reviews"],
  ["name", "name"],
]);

function badRequest(message: string): never {
  throw new HTTPException(400, { res: Response.json({ error: message }, { status: 400 }) });
}

function readText(query: Query, name: string) {
  const value = query[name];
  // MongoDB rejects null characters in a regex
  if (value !== undefined && (!value.trim() || value.includes("\0"))) {
    badRequest(`${name} must not be empty or contain null characters`);
  }
  return value;
}

function readList(query: Query, name: string) {
  const values = readText(query, name)
    ?.split(",")
    .map((value) => value.trim());
  if (values?.includes("")) badRequest(`${name} must be a comma-separated list without gaps`);
  return values;
}

function readNumber(query: Query, name: string, min: number, max: number) {
  const text = query[name];
  if (text === undefined) return undefined;
  const value = /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
  if (!(value >= min && value <= max)) badRequest(`${name} must be a number from ${min} to ${max}`);
  return value;
}

function readInteger(query: Query, name: string, min: number, max = Number.MAX_SAFE_INTEGER) {
  const value = readNumber(query, name, min, max);
  if (value !== undefined && !Number.isInteger(value)) badRequest(`${name} must be a whole number`);
  return value;
}

const readLimit = (query: Query) => readInteger(query, "limit", 1, 50) ?? 20;

function readSort(query: Query) {
  const sort = query.sort ?? "-reviews";
  const descending = sort.startsWith("-");
  const field = SORT_FIELDS.get(descending ? sort.slice(1) : sort);
  if (!field) {
    badRequest(`sort must be one of ${[...SORT_FIELDS.keys()].join(", ")}, with - for descending`);
  }
  return { field, direction: descending ? -1 : 1 } as const;
}

/** Filters shared by the list and the nearby search */
function typeAndRating(query: Query): Filter<Hotel>[] {
  const filters: Filter<Hotel>[] = [];

  const types = readList(query, "type");
  if (types) {
    if (!types.every((type) => (TYPES as string[]).includes(type))) {
      badRequest(`type must be one or more of ${TYPES.join(", ")}`);
    }
    filters.push({ type: { $in: types as HotelType[] } });
  }

  const minRating = readNumber(query, "min_rating", 0, 5);
  if (minRating !== undefined) filters.push({ "rating.average": { $gte: minRating } });

  return filters;
}

function listFilter(query: Query): Filter<Hotel> {
  const filters = typeAndRating(query);

  const q = readText(query, "q");
  if (q) {
    const match = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filters.push({ $or: [{ name: match }, { alt_names: match }] });
  }

  const city = readText(query, "city");
  if (city) filters.push({ city });

  const stars = readInteger(query, "stars", 1, 5);
  if (stars !== undefined) filters.push({ stars });

  const minStars = readInteger(query, "min_stars", 1, 5);
  if (minStars !== undefined) filters.push({ stars: { $gte: minStars } });

  // Two ranges overlap when each one starts before the other ends. Hotels without a price never match
  const priceMin = readInteger(query, "price_min", 0);
  const priceMax = readInteger(query, "price_max", 0);
  if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax) {
    badRequest("price_min must not be greater than price_max");
  }
  if (priceMin !== undefined) filters.push({ "price.max": { $gte: priceMin } });
  if (priceMax !== undefined) filters.push({ "price.min": { $lte: priceMax } });

  if (query.has_price !== undefined) {
    if (query.has_price !== "true") badRequest("has_price must be true when set");
    filters.push({ "price.min": { $ne: null } });
  }

  const amenities = readList(query, "amenities");
  if (amenities) filters.push({ amenities: { $all: amenities } });

  return filters.length ? { $and: filters } : {};
}

/** Counts each value of a field. $unwind skips nulls and works on single values as well as arrays */
const countBy = (field: string) => [
  { $unwind: `$${field}` },
  { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, value: "$_id", count: 1 } },
];

export function hotelRoutes(db: Db) {
  const app = new Hono();
  const hotels = db.collection<Hotel>("hotels");

  app.get("/", async (c) => {
    const query = c.req.query();
    const filter = listFilter(query);
    const { field, direction } = readSort(query);
    const page = readInteger(query, "page", 1) ?? 1;
    const limit = readLimit(query);

    const [data, total] = await Promise.all([
      hotels
        .aggregate<Hotel>(
          [
            { $match: filter },
            // MongoDB sorts nulls first when ascending, so sort on "is it missing" before the value
            { $addFields: { isMissing: { $eq: [{ $ifNull: [`$${field}`, null] }, null] } } },
            { $sort: { isMissing: 1, [field]: direction, slug: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { _id: 0, isMissing: 0 } },
          ],
          // Sorts names alphabetically whatever their case
          { collation: { locale: "en" } },
        )
        .toArray(),
      hotels.countDocuments(filter),
    ]);

    c.header("Cache-Control", "public, max-age=300");
    return c.json<HotelList>({
      data,
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  });

  app.get("/near", async (c) => {
    const query = c.req.query();
    const lat = readNumber(query, "lat", -90, 90) ?? badRequest("lat is required");
    const lng = readNumber(query, "lng", -180, 180) ?? badRequest("lng is required");
    const radiusKm = readNumber(query, "radius_km", 0, 50) ?? 3;
    const filters = typeAndRating(query);
    const limit = readLimit(query);

    const nearby = await hotels
      .aggregate<NearbyHotel>([
        {
          $geoNear: {
            near: { type: "Point", coordinates: [lng, lat] },
            distanceField: "distance_m",
            maxDistance: radiusKm * 1000,
            query: filters.length ? { $and: filters } : {},
            spherical: true,
          },
        },
        { $limit: limit },
        { $addFields: { distance_m: { $round: "$distance_m" } } },
        { $project: { _id: 0 } },
      ])
      .toArray();

    c.header("Cache-Control", "public, max-age=300");
    return c.json(nearby);
  });

  app.get("/filters", async (c) => {
    const [filters] = await hotels
      .aggregate<HotelFilters>([
        {
          $facet: {
            types: countBy("type"),
            cities: countBy("city"),
            amenities: countBy("amenities"),
            stars: countBy("stars"),
            price: [
              { $group: { _id: null, min: { $min: "$price.min" }, max: { $max: "$price.max" } } },
              { $project: { _id: 0 } },
            ],
          },
        },
        // The price facet is a list of one, or empty when there are no hotels
        { $set: { price: { $ifNull: [{ $first: "$price" }, { min: null, max: null }] } } },
      ])
      .toArray();

    c.header("Cache-Control", "public, max-age=3600");
    return c.json(filters);
  });

  // Keep last, or it would catch /near and /filters
  app.get("/:slug", async (c) => {
    const hotel = await hotels.findOne({ slug: c.req.param("slug") }, { projection: { _id: 0 } });
    if (!hotel) return c.json({ error: "Hotel not found" }, 404);

    c.header("Cache-Control", "public, max-age=300");
    return c.json(hotel);
  });

  return app;
}
