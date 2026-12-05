import type { Db } from "mongodb";

/** Share links expire 365 days after they were made */
export const SHARED_TRIP_TTL_SECONDS = 365 * 24 * 3600;

/**
 * The indexes the trip planner needs. createIndexes does nothing when they already exist.
 * Run by `npm run seed`, and by the API on the first shared-trip request after a cold start.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection("shared_trips").createIndexes([
    { key: { id: 1 }, unique: true },
    { key: { createdAt: 1 }, expireAfterSeconds: SHARED_TRIP_TTL_SECONDS },
  ]);
  for (const name of ["dishes", "trip_templates"]) {
    await db.collection(name).createIndexes([{ key: { slug: 1 }, unique: true }]);
  }
}
