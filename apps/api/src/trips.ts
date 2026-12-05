import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { Db } from "mongodb";
import { parseLocale } from "./i18n.ts";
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

  return app;
}
