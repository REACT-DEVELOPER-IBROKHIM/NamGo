import type { CityEvent, Place, TrendingItem } from "@namgo/shared";
import { Hono } from "hono";
import type { Db } from "mongodb";
import { hotelRoutes } from "./hotels.ts";

export function createApp(db: Db) {
  const app = new Hono();

  app.get("/health", async (c) => {
    await db.command({ ping: 1 });
    return c.json({ status: "ok" });
  });

  app.get("/places", async (c) => {
    const places = await db
      .collection<Place>("places")
      .find({}, { projection: { _id: 0 } })
      .sort({ name: 1 })
      .toArray();
    return c.json(places);
  });

  // Date filtering happens in the web app, where the demo clock decides what "today" is
  app.get("/events", async (c) => {
    const events = await db
      .collection<CityEvent>("events")
      .find({}, { projection: { _id: 0 } })
      .sort({ startDate: 1, slug: 1 })
      .toArray();
    return c.json(events);
  });

  app.get("/trending", async (c) => {
    const items = await db
      .collection<TrendingItem>("trending")
      .find({}, { projection: { _id: 0 } })
      .sort({ rank: 1 })
      .toArray();
    return c.json(items);
  });

  app.route("/hotels", hotelRoutes(db));

  return app;
}
