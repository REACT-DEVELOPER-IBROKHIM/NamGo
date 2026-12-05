import type { SightDoc } from "./sights.ts";
import { SIGHT_CATEGORIES } from "./sights.ts";

/** A sight as data/sights.json holds it: the seed adds created_at and updated_at */
export type SightSeed = Omit<SightDoc, "created_at" | "updated_at">;

const FIELDS = [
  "slug",
  "name",
  "description",
  "translations",
  "category",
  "tags",
  "city",
  "district",
  "region",
  "address",
  "location",
  "location_precise",
  "opening_hours",
  "entry_fee",
  "sources",
  "status",
  "source_type",
  "model3d",
];

const MODEL_FIELDS = ["path", "format", "size_bytes", "triangles", "heading_deg", "scale"];

// A file in apps/web/public/models, or wherever MODEL_BASE_URL points
const MODEL_PATH = /^models\/[a-z0-9]+(-[a-z0-9]+)*\.glb$/;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

const isTextOrNull = (value: unknown) => value === null || isText(value);

function isUrl(value: unknown) {
  if (typeof value !== "string") return false;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isPoint(value: unknown) {
  if (typeof value !== "object" || value === null) return false;
  const { type, coordinates } = value as { type?: unknown; coordinates?: unknown };
  if (type !== "Point" || !Array.isArray(coordinates) || coordinates.length !== 2) return false;
  const [lng, lat] = coordinates;
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

const isCount = (value: unknown) => Number.isInteger(value) && (value as number) > 0;

/** Problems with a sight's optional 3D model */
function modelProblems(model: unknown): string[] {
  if (model === undefined) return [];
  if (typeof model !== "object" || model === null || Array.isArray(model)) {
    return ["model3d: an object, or left out"];
  }
  const fields = model as Record<string, unknown>;
  const problems = Object.keys(fields)
    .filter((key) => !MODEL_FIELDS.includes(key))
    .map((key) => `model3d.${key}: unknown field`);
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(`model3d.${message}`);
  };
  check(typeof fields.path === "string" && MODEL_PATH.test(fields.path), "path: models/<name>.glb");
  check(fields.format === "glb", 'format: "glb"');
  check(isCount(fields.size_bytes), "size_bytes: a whole number above 0");
  check(isCount(fields.triangles), "triangles: a whole number above 0");
  const heading = fields.heading_deg;
  check(
    typeof heading === "number" && heading >= 0 && heading < 360,
    "heading_deg: from 0 up to 360",
  );
  check(typeof fields.scale === "number" && fields.scale > 0, "scale: a number above 0");
  return problems;
}

/** Every problem with one sight, each starting with the field it is about */
function problemsWith(item: unknown): string[] {
  if (typeof item !== "object" || item === null || Array.isArray(item)) return ["not an object"];
  const sight = item as Record<string, unknown>;
  const problems: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(message);
  };

  for (const key of Object.keys(sight)) check(FIELDS.includes(key), `${key}: unknown field`);
  check(typeof sight.slug === "string" && SLUG.test(sight.slug), "slug: lowercase-hyphenated");
  check(isText(sight.name), "name: required");
  check(isText(sight.description), "description: required");

  const translations = sight.translations as Record<string, Record<string, unknown>> | undefined;
  for (const lang of ["uz", "ru"]) {
    check(isText(translations?.[lang]?.name), `translations.${lang}.name: required`);
    check(isText(translations?.[lang]?.description), `translations.${lang}.description: required`);
  }

  check(
    SIGHT_CATEGORIES.includes(sight.category as SightDoc["category"]),
    `category: one of ${SIGHT_CATEGORIES.join(", ")}`,
  );
  check(
    Array.isArray(sight.tags) &&
      sight.tags.every((tag) => typeof tag === "string" && SLUG.test(tag)),
    "tags: a list of lowercase-hyphenated words",
  );
  for (const field of ["city", "district", "address", "opening_hours", "entry_fee"]) {
    check(isTextOrNull(sight[field]), `${field}: text or null`);
  }
  check(isText(sight.region), "region: required");
  check(sight.location === null || isPoint(sight.location), "location: a [lng, lat] Point or null");
  check(typeof sight.location_precise === "boolean", "location_precise: true or false");
  check(
    !(sight.location_precise === true && sight.location === null),
    "location_precise: can't be true without a location",
  );
  check(
    Array.isArray(sight.sources) && sight.sources.length > 0 && sight.sources.every(isUrl),
    "sources: at least one URL",
  );
  check(sight.status === "active", 'status: "active"');
  check(sight.source_type === "web_research", 'source_type: "web_research"');
  problems.push(...modelProblems(sight.model3d));
  return problems;
}

/** Parses data/sights.json, throwing one error that lists every problem found */
export function parseSights(json: string): SightSeed[] {
  const data: unknown = JSON.parse(json);
  if (!Array.isArray(data)) throw new Error("sights: expected a JSON array");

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
  if (problems.length)
    throw new Error(`sights: ${problems.length} problems\n${problems.join("\n")}`);
  return data as SightSeed[];
}
