import type {
  NearbyRestaurant,
  Restaurant,
  RestaurantDetail,
  RestaurantFilters,
  RestaurantList,
  RestaurantService,
  RestaurantSummary,
  RestaurantType,
} from "@namgo/shared";
import { Hono } from "hono";
import type { Db, Filter } from "mongodb";
import { isOpenAt } from "./opening-hours.ts";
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

const TYPES: RestaurantType[] = ["restaurant", "cafe", "fast_food", "canteen", "tea_house"];

const SERVICES: RestaurantService[] = ["dine_in", "takeaway", "delivery"];

const SORT_FIELDS = new Map([
  ["rating", "rating.average"],
  ["reviews", "rating.total_reviews"],
  // The most a person typically spends. Places priced "under N" have only a max
  ["price", "price.max"],
  ["name", "name"],
]);

// The list and nearby search leave these out. The detail endpoint returns everything
const SUMMARY = { _id: 0, alt_names: 0, links: 0, category: 0 } as const;

/**
 * Every restaurant passes through here on its way out. Image URLs point at the Google and
 * Yandex CDNs, which may change them. When photos move to our own storage, rewrite them here.
 */
const present = <T extends Pick<Restaurant, "images">>(restaurant: T): T => restaurant;

/**
 * Whether a place is open depends on the weekday, the time and hours that run past midnight,
 * which one MongoDB query can't express cleanly. So open_now is applied in code to every match
 * of the other filters. With under 100 restaurants that is cheap; revisit if it grows to thousands.
 */
const openAt = (at: Date) => (restaurant: Pick<Restaurant, "opening_hours">) =>
  isOpenAt(restaurant.opening_hours, at) === true;

/** Filters shared by the list and the nearby search */
function commonFilters(query: Query): Filter<Restaurant>[] {
  const filters: Filter<Restaurant>[] = [];

  const types = readChoices(query, "type", TYPES);
  if (types) filters.push({ type: { $in: types } });

  // Matches any of the cuisines, whatever their case
  const cuisines = readList(query, "cuisine");
  if (cuisines) {
    const patterns = cuisines.map((cuisine) => new RegExp(`^${escapeRegex(cuisine)}$`, "i"));
    filters.push({ cuisines: { $in: patterns } });
  }

  const minRating = readNumber(query, "min_rating", 0, 5);
  if (minRating !== undefined) filters.push({ "rating.average": { $gte: minRating } });

  return filters;
}

function listFilter(query: Query): Filter<Restaurant> {
  const filters = commonFilters(query);

  const q = readText(query, "q");
  if (q) {
    const match = { $regex: escapeRegex(q), $options: "i" };
    filters.push({ $or: [{ name: match }, { alt_names: match }] });
  }

  const services = readChoices(query, "services", SERVICES);
  if (services) filters.push({ services: { $all: services } });

  const minReviews = readInteger(query, "min_reviews", 0);
  if (minReviews !== undefined) filters.push({ "rating.total_reviews": { $gte: minReviews } });

  // A budget per person. Places without a price never match
  const maxPrice = readInteger(query, "max_price", 0);
  if (maxPrice !== undefined) filters.push({ "price.max": { $lte: maxPrice } });

  if (readFlag(query, "has_price")) filters.push({ "price.max": { $ne: null } });

  if (readFlag(query, "has_photos")) filters.push({ "images.0": { $exists: true } });

  return filters.length ? { $and: filters } : {};
}

export function restaurantRoutes(db: Db, now: () => Date) {
  const app = new Hono();
  const restaurants = db.collection<Restaurant>("restaurants");

  app.get("/", async (c) => {
    const query = c.req.query();
    const filter = listFilter(query);
    const openNow = readFlag(query, "open_now");
    const { field, direction } = readSort(query, SORT_FIELDS, "-reviews");
    const page = readPage(query);
    const limit = readLimit(query);
    const skip = (page - 1) * limit;

    const sorted = (paging: object[]) =>
      restaurants
        .aggregate<RestaurantSummary>(
          [
            { $match: filter },
            ...sortNullsLast(field, direction),
            ...paging,
            { $project: SUMMARY },
          ],
          // Sorts names alphabetically whatever their case
          { collation: { locale: "en" } },
        )
        .toArray();

    let data: RestaurantSummary[];
    let total: number;
    if (openNow) {
      const open = (await sorted([])).filter(openAt(now()));
      data = open.slice(skip, skip + limit);
      total = open.length;
    } else {
      [data, total] = await Promise.all([
        sorted([{ $skip: skip }, { $limit: limit }]),
        restaurants.countDocuments(filter),
      ]);
      // open_now results change by the minute, so only the others are cached
      c.header("Cache-Control", "public, max-age=300");
    }

    return c.json<RestaurantList>({ data: data.map(present), meta: pageMeta(page, limit, total) });
  });

  app.get("/near", async (c) => {
    const query = c.req.query();
    const lat = readNumber(query, "lat", -90, 90) ?? badRequest("lat is required");
    const lng = readNumber(query, "lng", -180, 180) ?? badRequest("lng is required");
    const radiusKm = readNumber(query, "radius_km", 0, 30) ?? 2;
    const filters = commonFilters(query);
    const openNow = readFlag(query, "open_now");
    const limit = readLimit(query);
    // A few places are pinned to the city centre because their real location is unknown
    if (!readFlag(query, "include_imprecise")) filters.push({ location_precise: { $ne: false } });

    let nearby = await restaurants
      .aggregate<NearbyRestaurant>([
        {
          $geoNear: {
            near: { type: "Point", coordinates: [lng, lat] },
            distanceField: "distance_m",
            maxDistance: radiusKm * 1000,
            query: filters.length ? { $and: filters } : {},
            spherical: true,
          },
        },
        // With open_now, the limit applies after filtering in code
        ...(openNow ? [] : [{ $limit: limit }]),
        { $addFields: { distance_m: { $round: "$distance_m" } } },
        { $project: SUMMARY },
      ])
      .toArray();

    if (openNow) {
      nearby = nearby.filter(openAt(now())).slice(0, limit);
    } else {
      c.header("Cache-Control", "public, max-age=300");
    }
    return c.json(nearby.map(present));
  });

  app.get("/filters", async (c) => {
    const [filters] = await restaurants
      .aggregate<RestaurantFilters>([
        {
          $facet: {
            types: countBy("type"),
            cuisines: countBy("cuisines"),
            services: countBy("services"),
            cities: countBy("city"),
            // $min and $max skip places without a price
            price: [
              { $group: { _id: null, min: { $min: "$price.max" }, max: { $max: "$price.max" } } },
              { $project: { _id: 0 } },
            ],
          },
        },
        // The price facet is a list of one, or empty when there are no restaurants
        { $set: { price: { $ifNull: [{ $first: "$price" }, { min: null, max: null }] } } },
      ])
      .toArray();

    c.header("Cache-Control", "public, max-age=3600");
    return c.json(filters);
  });

  // Keep last, or it would catch /near and /filters
  app.get("/:slug", async (c) => {
    const restaurant = await restaurants.findOne(
      { slug: c.req.param("slug") },
      { projection: { _id: 0 } },
    );
    if (!restaurant) return c.json({ error: "Restaurant not found" }, 404);

    c.header("Cache-Control", "public, max-age=300");
    return c.json<RestaurantDetail>({
      ...present(restaurant),
      open_now: isOpenAt(restaurant.opening_hours, now()),
    });
  });

  return app;
}
