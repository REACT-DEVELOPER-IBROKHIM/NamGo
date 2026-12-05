import type { GuideAttachment, GuideTurn } from "@namgo/shared";
import { Hono } from "hono";
import type { AskGuide, GuideRequest } from "./guide.ts";
import { parseLocale } from "./i18n.ts";

const MAX_MESSAGE = 500;
// Bounds what one request costs: only recent turns, each cut to a long answer's length
const MAX_TURNS = 20;
const MAX_TURN = 2000;
// Base64 lengths: a shrunk phone photo fits easily; a 3 MB PDF grows to 4 MB; both stay under Lambda's 6 MB
const MAX_IMAGE = 1_500_000;
const MAX_PDF = 4_000_000;
const MAX_NAME = 200;
// Plain base64 only, so a data: URL fails here with a 400 instead of at the model as a 503
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isTurn = (value: unknown): value is GuideTurn =>
  isRecord(value) &&
  (value.role === "user" || value.role === "guide") &&
  typeof value.text === "string";

const isBase64 = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max && BASE64.test(value);

/** The attachment, none, or the reason it is invalid */
function readAttachment(value: unknown): GuideAttachment | undefined | string {
  if (value === undefined) return undefined;
  if (!isRecord(value)) return "attachment must be an object";
  const { kind, mediaType, data, name } = value;

  if (kind === "image" && mediaType === "image/jpeg" && isBase64(data, MAX_IMAGE)) {
    return { kind, mediaType, data };
  }
  const named = typeof name === "string" && name.trim() !== "" && name.length <= MAX_NAME;
  if (kind === "pdf" && mediaType === "application/pdf" && isBase64(data, MAX_PDF) && named) {
    return { kind, mediaType, data, name };
  }
  return `attachment must be a JPEG photo (up to ${MAX_IMAGE} base64 characters) or a named PDF (up to ${MAX_PDF})`;
}

/** The request, or the reason it is invalid */
function readRequest(body: unknown): GuideRequest | string {
  if (!isRecord(body)) return "body must be a JSON object";

  const attachment = readAttachment(body.attachment);
  if (typeof attachment === "string") return attachment;

  const message = typeof body.message === "string" ? body.message.trim() : "";
  // A photo or PDF can speak for itself, so text is optional only then
  if ((!message && !attachment) || message.length > MAX_MESSAGE) {
    return `message must be text of 1 to ${MAX_MESSAGE} characters, or empty with an attachment`;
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
    ...(attachment && { attachment }),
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
