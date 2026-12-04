import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { db } from "./db.ts";

serve({ fetch: createApp(db).fetch, port: 4000 }, ({ port }) => {
  console.log(`API on http://localhost:${port}`);
});
