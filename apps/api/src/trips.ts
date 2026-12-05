import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Db } from "mongodb";
import type { TemplateDoc } from "./i18n.ts";
import { localize, parseLocale } from "./i18n.ts";
import { arrange } from "./planner/arrange.ts";
import { loadCatalog } from "./planner/catalog.ts";
import { LIMITS } from "./planner/constants.ts";
import { parseArrangeRequest } from "./planner/validate.ts";
import { badRequest } from "./query.ts";

export function tripRoutes(db: Db, now: () => Date) {
  const app = new Hono();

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

  return app;
}
