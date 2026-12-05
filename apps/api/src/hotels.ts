import type { Hotel, HotelFilters, HotelList, HotelType, NearbyHotel } from "@namgo/shared";
import { Hono } from "hono";
import type { Db, Filter } from "mongodb";
import {
  badRequest,
  countBy,
  escapeRegex,
  pageMeta,
  type Query,
  readChoices,
  readFlag,
  readInteger,
  readLimit,
  readList,
  readNumber,
  readPage,
  readSort,
  readText,
  sortNullsLast,
} from "./query.ts";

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

/** Filters shared by the list and the nearby search */
function typeAndRating(query: Query): Filter<Hotel>[] {
  const filters: Filter<Hotel>[] = [];

  const types = readChoices(query, "type", TYPES);
  if (types) filters.push({ type: { $in: types } });

  const minRating = readNumber(query, "min_rating", 0, 5);
  if (minRating !== undefined) filters.push({ "rating.average": { $gte: minRating } });

  return filters;
}

function listFilter(query: Query): Filter<Hotel> {
  const filters = typeAndRating(query);

  const q = readText(query, "q");
  if (q) {
    const match = { $regex: escapeRegex(q), $options: "i" };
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

  if (readFlag(query, "has_price")) filters.push({ "price.min": { $ne: null } });

  const amenities = readList(query, "amenities");
  if (amenities) filters.push({ amenities: { $all: amenities } });

  return filters.length ? { $and: filters } : {};
}

export function hotelRoutes(db: Db) {
  const app = new Hono();
  const hotels = db.collection<Hotel>("hotels");

  app.get("/", async (c) => {
    const query = c.req.query();
    const filter = listFilter(query);
    const { field, direction } = readSort(query, SORT_FIELDS, "-reviews");
    const page = readPage(query);
    const limit = readLimit(query);

    const [data, total] = await Promise.all([
      hotels
        .aggregate<Hotel>(
          [
            { $match: filter },
            ...sortNullsLast(field, direction),
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { _id: 0 } },
          ],
          // Sorts names alphabetically whatever their case
          { collation: { locale: "en" } },
        )
        .toArray(),
      hotels.countDocuments(filter),
    ]);

    c.header("Cache-Control", "public, max-age=300");
    return c.json<HotelList>({ data, meta: pageMeta(page, limit, total) });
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
