import { handle } from "hono/aws-lambda";
import { createApp } from "./app.ts";
import { db } from "./db.ts";

export const handler = handle(createApp(db));
