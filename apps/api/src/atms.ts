import type { Atm, AtmList } from "@namgo/shared";
import { Hono } from "hono";
import type { Db } from "mongodb";

/** How an ATM is stored: as the API returns it, plus when it was added */
export type AtmDoc = Atm & { created_at: Date; updated_at: Date };

/** Created by `npm run seed:atms`. createIndexes does nothing when the index already exists */
export const ensureAtmIndexes = (db: Db) =>
  db.collection<AtmDoc>("atms").createIndexes([{ key: { slug: 1 }, unique: true }]);

// There are only a few, so the map gets them all at once
export function atmRoutes(db: Db) {
  const app = new Hono();

  app.get("/", async (c) => {
    const data = await db
      .collection<AtmDoc>("atms")
      .find({}, { projection: { _id: 0, created_at: 0, updated_at: 0 } })
      .sort({ bank: 1, slug: 1 })
      .toArray();
    return c.json<AtmList>({ data, meta: { total: data.length } });
  });

  return app;
}
