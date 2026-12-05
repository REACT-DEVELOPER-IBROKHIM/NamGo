import type {
  ArrangeRequest,
  LayoutStop,
  Meal,
  SharedTripRequest,
  TripBudget,
  TripInterest,
  TripLayout,
  TripPace,
  TripPick,
  TripPickKind,
  TripPrefs,
} from "@namgo/shared";
import { badRequest } from "../query.ts";
import { LIMITS } from "./constants.ts";

const PICK_KINDS: readonly TripPickKind[] = ["sight", "event", "dish", "restaurant", "hotel"];
const PACES: readonly TripPace[] = ["relaxed", "normal", "busy"];
const BUDGETS: readonly TripBudget[] = ["economy", "mid", "premium"];
const INTERESTS: readonly TripInterest[] = [
  "food",
  "history",
  "festival",
  "nature",
  "shopping",
  "photos",
];
const MEALS: readonly Meal[] = ["breakfast", "lunch", "dinner"];
const SLUG = /^[a-z0-9-]{1,80}$/;
const MAX_STOPS_PER_DAY = 12;
const MAX_DATE_DISTANCE_DAYS = 400;
const DAY_MS = 24 * 60 * 60 * 1000;
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

type Now = () => Date;
type Obj = Record<string, unknown>;

const isObject = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function object(value: unknown, name: string): Obj {
  if (!isObject(value)) badRequest(`${name} must be an object`);
  return value;
}

function array(value: unknown, name: string, max: number, min = 0): unknown[] {
  if (!Array.isArray(value) || value.length > max || value.length < min) {
    badRequest(`${name} must be an array of ${min === 0 ? "at most" : `${min} to`} ${max} items`);
  }
  return value;
}

function boolean(value: unknown, name: string) {
  if (typeof value !== "boolean") badRequest(`${name} must be true or false`);
  return value;
}

function choice<T extends string>(value: unknown, name: string, allowed: readonly T[]): T {
  if (typeof value !== "string" || !(allowed as readonly string[]).includes(value)) {
    badRequest(`${name} must be one of ${allowed.join(", ")}`);
  }
  return value as T;
}

function whole(value: unknown, name: string, max: number) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > max) {
    badRequest(`${name} must be a whole number from 1 to ${max}`);
  }
  return value;
}

function slug(value: unknown, name: string) {
  if (typeof value !== "string" || !SLUG.test(value)) {
    badRequest(`${name} must be a slug of lowercase letters, digits and hyphens, up to 80 long`);
  }
  return value;
}

/** A real calendar date within 400 days of today in Tashkent (UTC+5) */
function startDate(value: unknown, name: string, now: Now) {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) badRequest(`${name} must be a date as YYYY-MM-DD`);
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!real) badRequest(`${name} must be a real calendar date`);
  const shifted = new Date(now().getTime() + TASHKENT_OFFSET_MS);
  const today = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  if (Math.abs(date.getTime() - today) > MAX_DATE_DISTANCE_DAYS * DAY_MS) {
    badRequest(`${name} must be within ${MAX_DATE_DISTANCE_DAYS} days of today`);
  }
  return value as string;
}

function parsePrefs(value: unknown, now: Now): TripPrefs {
  const p = object(value, "prefs");
  const interests = array(p.interests, "prefs.interests", INTERESTS.length).map((item, i) =>
    choice(item, `prefs.interests[${i}]`, INTERESTS),
  );
  if (new Set(interests).size !== interests.length) {
    badRequest("prefs.interests must not repeat a value");
  }
  return {
    startDate: startDate(p.startDate, "prefs.startDate", now),
    days: whole(p.days, "prefs.days", LIMITS.days),
    people: whole(p.people, "prefs.people", LIMITS.people),
    withKids: boolean(p.withKids, "prefs.withKids"),
    withElders: boolean(p.withElders, "prefs.withElders"),
    pace: choice(p.pace, "prefs.pace", PACES),
    budget: choice(p.budget, "prefs.budget", BUDGETS),
    vegetarian: boolean(p.vegetarian, "prefs.vegetarian"),
    interests,
  };
}

function parsePick(value: unknown, name: string): TripPick {
  const pick = object(value, name);
  return {
    kind: choice(pick.kind, `${name}.kind`, PICK_KINDS),
    slug: slug(pick.slug, `${name}.slug`),
  };
}

function parseStop(value: unknown, name: string): LayoutStop {
  const stop = object(value, name);
  const kind = choice(stop.kind, `${name}.kind`, ["sight", "event", "meal", "rest"] as const);
  if (kind === "rest") return { kind };
  if (kind !== "meal") {
    for (const field of ["dish", "suggested"]) {
      if (stop[field] !== undefined) badRequest(`${name}.${field} is only allowed on meal stops`);
    }
    return { kind, slug: slug(stop.slug, `${name}.slug`) };
  }
  const meal = choice(stop.meal, `${name}.meal`, MEALS);
  const at = choice(stop.at, `${name}.at`, ["restaurant", "hotel"] as const);
  if (at === "hotel" && meal !== "breakfast") {
    badRequest(`${name}.meal must be breakfast when ${name}.at is hotel`);
  }
  const result: LayoutStop = { kind, meal, at, slug: slug(stop.slug, `${name}.slug`) };
  if (stop.dish !== undefined) result.dish = slug(stop.dish, `${name}.dish`);
  if (stop.suggested !== undefined) {
    if (stop.suggested !== true) badRequest(`${name}.suggested must be true when present`);
    result.suggested = true;
  }
  return result;
}

function parseLayout(value: unknown): TripLayout {
  return array(value, "layout", LIMITS.days, 1).map((day, d) =>
    array(day, `layout[${d}]`, MAX_STOPS_PER_DAY).map((stop, s) =>
      parseStop(stop, `layout[${d}][${s}]`),
    ),
  );
}

/** Builds the request from known fields only, so anything else the client sent is dropped */
export function parseArrangeRequest(body: unknown, now: Now = () => new Date()): ArrangeRequest {
  const b = object(body, "body");
  const request: ArrangeRequest = {
    prefs: parsePrefs(b.prefs, now),
    picks: array(b.picks, "picks", LIMITS.picks).map((pick, i) => parsePick(pick, `picks[${i}]`)),
  };
  if (b.layout !== undefined) request.layout = parseLayout(b.layout);
  return request;
}

export function parseSharedTripRequest(
  body: unknown,
  now: Now = () => new Date(),
): SharedTripRequest {
  const b = object(body, "body");
  const request: SharedTripRequest = {
    prefs: parsePrefs(b.prefs, now),
    layout: parseLayout(b.layout),
  };
  if (b.hotel !== undefined) request.hotel = slug(b.hotel, "hotel");
  return request;
}
