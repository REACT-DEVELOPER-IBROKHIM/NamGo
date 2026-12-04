import type { AssistantRequest, GuideTurn } from "@namgo/shared";
import { Hono } from "hono";
import type { AskGuide } from "./guide.ts";
import { parseLocale } from "./i18n.ts";

const MAX_MESSAGE = 500;
// Bounds what one request costs: only recent turns, each cut to a long answer's length
const MAX_TURNS = 20;
const MAX_TURN = 2000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isTurn = (value: unknown): value is GuideTurn =>
  isRecord(value) &&
  (value.role === "user" || value.role === "guide") &&
  typeof value.text === "string";

/** The request, or the reason it is invalid */
function readRequest(body: unknown): Required<AssistantRequest> | string {
  if (!isRecord(body)) return "body must be a JSON object";

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE) {
    return `message must be text of 1 to ${MAX_MESSAGE} characters`;
  }

  const history = body.history ?? [];
  if (!Array.isArray(history) || !history.every(isTurn)) {
    return 'history must be a list of { role: "user" | "guide", text }';
  }
  return {
    message,
    history: history
      // A photo-only turn has no text, and the model rejects empty turns
      .filter((turn) => turn.text.trim())
      .slice(-MAX_TURNS)
      .map((turn) => ({ role: turn.role, text: turn.text.slice(0, MAX_TURN) })),
  };
}

export function assistantRoutes(ask: AskGuide) {
  return new Hono().post("/", async (c) => {
    const request = readRequest(await c.req.json().catch(() => null));
    if (typeof request === "string") return c.json({ error: request }, 400);

    try {
      return c.json(await ask(request, parseLocale(c.req.query("lang"))));
    } catch (error) {
      // 503 tells the web app to fall back to its rule-based answers
      console.error("Guide failed", error);
      return c.json({ error: "The guide is unavailable right now" }, 503);
    }
  });
}
