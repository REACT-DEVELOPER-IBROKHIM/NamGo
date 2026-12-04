import type { Place } from "@namgo/shared";
import { Hono } from "hono";
import type { Db } from "mongodb";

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

  return app;
}
