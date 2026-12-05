import type { Atm } from "@namgo/shared";

const FIELDS = ["slug", "bank", "location", "opening_hours", "phone", "source"];
const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

// A day is null when closed. close may be 24:00, or earlier than open for hours past midnight
function isDay(value: unknown) {
  if (value === null) return true;
  if (typeof value !== "object") return false;
  const { open, close } = value as { open?: unknown; close?: unknown };
  return (
    typeof open === "string" &&
    TIME.test(open) &&
    typeof close === "string" &&
    (TIME.test(close) || close === "24:00")
  );
}

function isHours(value: unknown) {
  if (value === null) return true;
  if (typeof value !== "object" || Array.isArray(value)) return false;
  const days = value as Record<string, unknown>;
  return (
    Object.keys(days).length === WEEKDAYS.length &&
    WEEKDAYS.every((day) => day in days && isDay(days[day]))
  );
}

// Namangan city and its outskirts
function isInNamangan(value: unknown) {
  if (typeof value !== "object" || value === null) return false;
  const { type, coordinates } = value as { type?: unknown; coordinates?: unknown };
  if (type !== "Point" || !Array.isArray(coordinates) || coordinates.length !== 2) return false;
  const [lng, lat] = coordinates;
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    lng > 71.5 &&
    lng < 71.8 &&
    lat > 40.9 &&
    lat < 41.1
  );
}

/** Every problem with one ATM, each starting with the field it is about */
function problemsWith(item: unknown): string[] {
  if (typeof item !== "object" || item === null || Array.isArray(item)) return ["not an object"];
  const atm = item as Record<string, unknown>;
  const problems: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(message);
  };

  for (const key of Object.keys(atm)) check(FIELDS.includes(key), `${key}: unknown field`);
  check(typeof atm.slug === "string" && SLUG.test(atm.slug), "slug: lowercase-hyphenated");
  check(isText(atm.bank), "bank: required");
  check(isInNamangan(atm.location), "location: a [lng, lat] Point in Namangan");
  check(isHours(atm.opening_hours), "opening_hours: open and close for every weekday, or null");
  check(atm.phone === null || isText(atm.phone), "phone: text or null");
  check(
    typeof atm.source === "string" && atm.source.startsWith("https://www.openstreetmap.org/"),
    "source: an OpenStreetMap URL",
  );
  return problems;
}

/** Parses data/atms.json, throwing one error that lists every problem found */
export function parseAtms(json: string): Atm[] {
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data)) throw new Error("atms: expected a JSON array");

  const problems: string[] = [];
  const slugs = new Set<string>();
  data.forEach((item, index) => {
    const slug = (item as { slug?: unknown })?.slug;
    const label = typeof slug === "string" ? slug : `#${index}`;
    for (const problem of problemsWith(item)) problems.push(`${label}: ${problem}`);
    if (typeof slug === "string") {
      if (slugs.has(slug)) problems.push(`${label}: slug: used more than once`);
      slugs.add(slug);
    }
  });
  if (problems.length) throw new Error(`atms: ${problems.length} problems\n${problems.join("\n")}`);
  return data as Atm[];
}
