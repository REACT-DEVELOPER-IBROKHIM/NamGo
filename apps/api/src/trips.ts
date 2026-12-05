import { randomBytes } from "node:crypto";
import type { SharedTrip, SharedTripRequest } from "@namgo/shared";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Db } from "mongodb";
import type { TemplateDoc } from "./i18n.ts";
import { localize, parseLocale } from "./i18n.ts";
import { ensureIndexes } from "./indexes.ts";
import { arrange } from "./planner/arrange.ts";
import { loadCatalog } from "./planner/catalog.ts";
import { LIMITS } from "./planner/constants.ts";
import { parseArrangeRequest, parseSharedTripRequest } from "./planner/validate.ts";
import { badRequest } from "./query.ts";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const ID_PATTERN = /^[0-9A-Za-z]{12}$/;

// The slight bias from 256 % 62 is fine for an unguessable link
const newId = () =>
  Array.from(randomBytes(12), (byte) => ALPHABET[byte % ALPHABET.length]).join("");

type SharedTripDoc = SharedTripRequest & { id: string; createdAt: Date };

export function tripRoutes(db: Db, now: () => Date) {
  const app = new Hono();
  const shared = db.collection<SharedTripDoc>("shared_trips");

  // Once per cold start, before the first shared-trip write or read. A failure clears the memo
  // so the next request retries, and is logged rather than thrown
  let indexes: Promise<unknown> | undefined;
  const readyIndexes = async () => {
    indexes ??= ensureIndexes(db).catch((error) => {
      indexes = undefined;
      console.error("Could not create the trip indexes", error);
    });
    await indexes;
  };

  app.post(
    "/arrange",
    bodyLimit({
      maxSize: LIMITS.bodyBytes,
      onError: (c) => c.json({ error: "body must be at most 32 KB" }, 413),
    }),
    async (c) => {
      const locale = parseLocale(c.req.query("lang"));
      const body: unknown = await c.req.json().catch(() => badRequest("body must be JSON"));
      const request = parseArrangeRequest(body, now);
      return c.json(arrange(await loadCatalog(db, request, locale), request, locale));
    },
  );

  // Registered per route, so the body limit above applies to POST /arrange only
  app.get("/templates", async (c) => {
    const locale = parseLocale(c.req.query("lang"));
    const docs = await db
      .collection<TemplateDoc>("trip_templates")
      .find({}, { projection: { _id: 0 } })
      .sort({ rank: 1, slug: 1 })
      .toArray();
    return c.json(docs.map((doc) => localize(doc, locale)));
  });

  app.post(
    "/shared",
    bodyLimit({
      maxSize: LIMITS.bodyBytes,
      onError: (c) => c.json({ error: "body must be at most 32 KB" }, 413),
    }),
    async (c) => {
      const body: unknown = await c.req.json().catch(() => badRequest("body must be JSON"));
      const request = parseSharedTripRequest(body, now);
      await readyIndexes();
      for (let attempt = 0; ; attempt++) {
        const id = newId();
        try {
          await shared.insertOne({ id, ...request, createdAt: new Date() });
          return c.json({ id }, 201);
        } catch (error) {
          // A taken id: try one more
          if ((error as { code?: number }).code === 11000 && attempt === 0) continue;
          throw error;
        }
      }
    },
  );

  app.get("/shared/:id", async (c) => {
    const id = c.req.param("id");
    const notFound = () => c.json({ error: "Shared trip not found" }, 404);
    if (!ID_PATTERN.test(id)) return notFound();
    const locale = parseLocale(c.req.query("lang"));
    await readyIndexes();
    const doc = await shared.findOne({ id });
    if (!doc) return notFound();
    const request = {
      prefs: doc.prefs,
      picks: doc.hotel ? [{ kind: "hotel" as const, slug: doc.hotel }] : [],
      layout: doc.layout,
    };
    const trip = arrange(await loadCatalog(db, request, locale), request, locale);
    const result: SharedTrip = { id: doc.id, prefs: doc.prefs, trip };
    return c.json(result);
  });

  return app;
}
