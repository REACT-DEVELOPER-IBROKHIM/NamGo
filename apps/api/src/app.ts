import type {
  AgendaItem,
  CityEvent,
  CitySpot,
  Place,
  TrendingItem,
  TrendingPlace,
} from "@namgo/shared";
import { type Context, Hono } from "hono";
import type { Db } from "mongodb";
import { byDay } from "./agenda.ts";
import { assistantRoutes } from "./assistant.ts";
import { atmRoutes } from "./atms.ts";
import { dishRoutes } from "./dishes.ts";
import { type AskGuide, claudeGuide } from "./guide.ts";
import { hotelRoutes } from "./hotels.ts";
import {
  type AgendaItemDoc,
  type EventDoc,
  localize,
  type PlaceDoc,
  parseLocale,
  type Translatable,
} from "./i18n.ts";
import { restaurantRoutes } from "./restaurants.ts";
import { sightRoutes } from "./sights.ts";
import { tripRoutes } from "./trips.ts";

// The guide is injectable so tests never call the paid model, and the clock so they can fix "now".
// MODEL_BASE_URL is where the 3D models live, such as a CDN. Unset, the website serves them
export function createApp(
  db: Db,
  askGuide: AskGuide = claudeGuide(db),
  now: () => Date = () => new Date(),
  modelBaseUrl = process.env.MODEL_BASE_URL || "/",
) {
  const app = new Hono();

  app.get("/health", async (c) => {
    await db.command({ ping: 1 });
    return c.json({ status: "ok" });
  });

  // Sorted after translating, so each language gets its own alphabetical order
  app.get("/places", async (c) => {
    const locale = parseLocale(c.req.query("lang"));
    const docs = await db
      .collection<PlaceDoc>("places")
      .find({}, { projection: { _id: 0 } })
      .toArray();
    const places = docs.map((doc) => localize<Place>(doc, locale));
    return c.json(places.sort((a, b) => a.name.localeCompare(b.name, locale)));
  });

  // Date filtering happens in the web app, where the demo clock decides what "today" is
  app.get("/events", async (c) => {
    const locale = parseLocale(c.req.query("lang"));
    const docs = await db
      .collection<EventDoc>("events")
      .find({}, { projection: { _id: 0 } })
      .sort({ startDate: 1, slug: 1 })
      .toArray();
    return c.json(docs.map((doc) => localize<CityEvent>(doc, locale)));
  });

  // An event's program, grouped by day. An unknown event simply has none
  app.get("/events/:slug/agenda", async (c) => {
    const locale = parseLocale(c.req.query("lang"));
    const docs = await db
      .collection<AgendaItemDoc>("agenda")
      .find({ eventSlug: c.req.param("slug") }, { projection: { _id: 0 } })
      .sort({ date: 1, start: 1 })
      .toArray();
    return c.json(byDay(docs.map((doc) => localize<AgendaItem>(doc, locale))));
  });

  // Each ranked list is its own collection, in the reader's language
  const ranked =
    <T extends object>(name: string) =>
    async (c: Context) => {
      const locale = parseLocale(c.req.query("lang"));
      const docs = await db
        .collection<Translatable<T, keyof T>>(name)
        .find({}, { projection: { _id: 0 } })
        .sort({ rank: 1 })
        .toArray();
      // The projection drops _id, which the driver's types still include
      return c.json(docs.map((doc) => localize<T>(doc as Translatable<T, keyof T>, locale)));
    };

  app.get("/trending", ranked<TrendingItem>("trending"));
  app.get("/trending/places", ranked<TrendingPlace>("trending_places"));
  app.get("/spots", ranked<CitySpot>("city_spots"));

  app.route("/dishes", dishRoutes(db));
  app.route("/hotels", hotelRoutes(db));
  app.route("/restaurants", restaurantRoutes(db, now));
  app.route("/sights", sightRoutes(db, modelBaseUrl));
  app.route("/atms", atmRoutes(db));
  app.route("/trips", tripRoutes(db, now));
  app.route("/assistant", assistantRoutes(askGuide));

  return app;
}
