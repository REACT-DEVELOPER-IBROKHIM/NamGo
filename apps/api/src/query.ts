import { HTTPException } from "hono/http-exception";

/** Reading and checking query parameters, shared by the hotel and restaurant endpoints */

export type Query = Record<string, string>;

export function badRequest(message: string): never {
  throw new HTTPException(400, { res: Response.json({ error: message }, { status: 400 }) });
}

export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function readText(query: Query, name: string) {
  const value = query[name];
  // MongoDB rejects null characters in a regex
  if (value !== undefined && (!value.trim() || value.includes("\0"))) {
    badRequest(`${name} must not be empty or contain null characters`);
  }
  return value;
}

export function readList(query: Query, name: string) {
  const values = readText(query, name)
    ?.split(",")
    .map((value) => value.trim());
  if (values?.includes("")) badRequest(`${name} must be a comma-separated list without gaps`);
  return values;
}

/** A list whose every value must be one of allowed */
export function readChoices<T extends string>(query: Query, name: string, allowed: readonly T[]) {
  const values = readList(query, name);
  if (values && !values.every((value) => (allowed as readonly string[]).includes(value))) {
    badRequest(`${name} must be one or more of ${allowed.join(", ")}`);
  }
  return values as T[] | undefined;
}

export function readNumber(query: Query, name: string, min: number, max: number) {
  const text = query[name];
  if (text === undefined) return undefined;
  const value = /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
  if (!(value >= min && value <= max)) badRequest(`${name} must be a number from ${min} to ${max}`);
  return value;
}

export function readInteger(
  query: Query,
  name: string,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
) {
  const value = readNumber(query, name, min, max);
  if (value !== undefined && !Number.isInteger(value)) badRequest(`${name} must be a whole number`);
  return value;
}

/** A switch that is either left out or set to true */
export function readFlag(query: Query, name: string) {
  const value = query[name];
  if (value !== undefined && value !== "true") badRequest(`${name} must be true when set`);
  return value === "true";
}

/** true or 1 turns it on; false, 0 or leaving it out turns it off */
export function readSwitch(query: Query, name: string) {
  const value = query[name];
  if (value === undefined || value === "false" || value === "0") return false;
  if (value === "true" || value === "1") return true;
  badRequest(`${name} must be true, false, 1 or 0`);
}

export const readLimit = (query: Query) => readInteger(query, "limit", 1, 50) ?? 20;

export const readPage = (query: Query) => readInteger(query, "page", 1) ?? 1;

/** sort is a key of fields, with - in front for descending */
export function readSort(query: Query, fields: Map<string, string>, fallback: string) {
  const sort = query.sort ?? fallback;
  const descending = sort.startsWith("-");
  const field = fields.get(descending ? sort.slice(1) : sort);
  if (!field) {
    badRequest(`sort must be one of ${[...fields.keys()].join(", ")}, with - for descending`);
  }
  return { field, direction: descending ? -1 : 1 } as const;
}

/**
 * Pipeline stages that sort on field with missing values last in both directions.
 * MongoDB sorts nulls first when ascending, so sort on "is it missing" before the value.
 * Ties fall back to slug so pages never overlap.
 */
export const sortNullsLast = (field: string, direction: 1 | -1) => [
  { $addFields: { isMissing: { $eq: [{ $ifNull: [`$${field}`, null] }, null] } } },
  { $sort: { isMissing: 1, [field]: direction, slug: 1 } },
  { $unset: "isMissing" },
];

export const pageMeta = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  pages: Math.ceil(total / limit),
});

/** Counts each value of a field. $unwind skips nulls and works on single values as well as arrays */
export const countBy = (field: string) => [
  { $unwind: `$${field}` },
  { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, value: "$_id", count: 1 } },
];
