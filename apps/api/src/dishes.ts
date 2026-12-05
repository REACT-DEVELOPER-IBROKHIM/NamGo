import type {
  Dish,
  DishDetail,
  DishRestaurant,
  Restaurant,
  RestaurantSummary,
} from "@namgo/shared";
import { Hono } from "hono";
import type { Db } from "mongodb";
import { type DishDoc, localize, parseLocale } from "./i18n.ts";
import { escapeRegex } from "./query.ts";

// Same shape as the restaurant list
const SUMMARY = { _id: 0, alt_names: 0, links: 0, category: 0 } as const;
const MAX_RESTAURANTS = 5;

export function dishRoutes(db: Db) {
  const app = new Hono();
  const dishes = db.collection<DishDoc>("dishes");
  const restaurants = db.collection<Restaurant>("restaurants");

  app.get("/", async (c) => {
    const locale = parseLocale(c.req.query("lang"));
    const docs = await dishes.find({}, { projection: { _id: 0 } }).toArray();
    const list = docs.map((doc) => localize<Dish>(doc, locale));
    return c.json(list.sort((a, b) => a.name.localeCompare(b.name, locale)));
  });

  app.get("/:slug", async (c) => {
    const locale = parseLocale(c.req.query("lang"));
    const doc = await dishes.findOne({ slug: c.req.param("slug") }, { projection: { _id: 0 } });
    if (!doc) return c.json({ error: "Dish not found" }, 404);
    const dish = localize<Dish>(doc, locale);

    // Known places first, in the dish's own order
    const known = await restaurants
      .find({ slug: { $in: dish.served_at } }, { projection: SUMMARY })
      .toArray();
    const knownBySlug = new Map(known.map((r) => [r.slug, r as RestaurantSummary]));
    const found: DishRestaurant[] = dish.served_at.flatMap((slug) => {
      const restaurant = knownBySlug.get(slug);
      return restaurant ? [{ ...restaurant, confirmed: true }] : [];
    });

    // Then any restaurant with a matching cuisine, best rated first: a guess, not confirmed
    if (found.length < MAX_RESTAURANTS && dish.served_by_cuisine.length) {
      const patterns = dish.served_by_cuisine.map((n) => new RegExp(`^${escapeRegex(n)}$`, "i"));
      const taken = found.map((r) => r.slug);
      const byCuisine = await restaurants
        .find({ cuisines: { $in: patterns }, slug: { $nin: taken } }, { projection: SUMMARY })
        .sort({ "rating.average": -1, slug: 1 })
        .limit(MAX_RESTAURANTS - found.length)
        .toArray();
      found.push(...byCuisine.map((r) => ({ ...(r as RestaurantSummary), confirmed: false })));
    }

    return c.json<DishDetail>({ ...dish, restaurants: found.slice(0, MAX_RESTAURANTS) });
  });

  return app;
}
