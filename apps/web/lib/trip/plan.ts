import type { TripLayout, TripPick } from "@namgo/shared";
import {
  MAX_STOPS_PER_DAY,
  moveDown,
  moveToDay,
  moveUp,
  pickOfStop,
  removeStop,
  swapRestaurant,
} from "./edit.ts";

// Pure helpers for the plan view. Prices are written the way formatPrice writes them

const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

/** "1.2M–1.8M", or one number when both ends match */
export function somRange(min: number, max: number): string {
  return min === max ? compact.format(min) : `${compact.format(min)}–${compact.format(max)}`;
}

/** "80K–120K UZS", the unit written once */
export const priceRange = (min: number, max: number): string => `${somRange(min, max)} UZS`;

/** Dollars to the nearest $5. A cost above nothing never shows as $0 */
const toUsd = (som: number, rate: number) =>
  som > 0 ? Math.max(5, Math.round(som / rate / 5) * 5) : 0;

/** "$20–35", or "$20" when both ends round the same */
export function usdRange(min: number, max: number, rate: number): string {
  const low = toUsd(min, rate);
  const high = toUsd(max, rate);
  return low === high ? `$${low}` : `$${low}–${high}`;
}

const weekdays = new Map<string, Intl.DateTimeFormat>();

/** "Sat" / "сб" / "Shan" for a YYYY-MM-DD date, read in UTC so it never shifts a day */
export function weekday(date: string, locale: string): string {
  let format = weekdays.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
    weekdays.set(locale, format);
  }
  return format.format(new Date(date));
}

/** One change the visitor makes to a stop, by its day and its place in that day */
export type Edit =
  | { type: "up" | "down" | "remove"; day: number; index: number }
  | { type: "toDay"; day: number; index: number; toDay: number }
  | { type: "swap"; day: number; index: number; slug: string };

const samePick = (a: TripPick | null, b: TripPick) => a?.kind === b.kind && a.slug === b.slug;

function editLayout(layout: TripLayout, edit: Edit): TripLayout {
  const { day, index } = edit;
  switch (edit.type) {
    case "up":
      return moveUp(layout, day, index);
    case "down":
      return moveDown(layout, day, index);
    case "remove":
      return removeStop(layout, day, index);
    case "toDay":
      return moveToDay(layout, day, index, edit.toDay);
    case "swap":
      return swapRestaurant(layout, day, index, edit.slug);
  }
}

/**
 * The layout and picks after an edit, or null when the edit can't be made. Removing a stop
 * also removes its pick, unless another stop still stands for it; a hotel breakfast or a rest
 * stop has no pick, so removing one only edits the layout
 */
export function applyEdit(
  layout: TripLayout,
  picks: TripPick[],
  edit: Edit,
): { layout: TripLayout; picks: TripPick[] } | null {
  const next = editLayout(layout, edit);
  if (next === layout) return null;
  if (edit.type !== "remove") return { layout: next, picks };

  const removed = pickOfStop(layout[edit.day][edit.index]);
  const stillThere = (pick: TripPick) =>
    next.flat().some((stop) => samePick(pickOfStop(stop), pick));
  if (!removed || stillThere(removed)) return { layout: next, picks };
  return { layout: next, picks: picks.filter((pick) => !samePick(removed, pick)) };
}

/** The days a stop on `day` can move to, with the full ones marked */
export const moveTargets = (layout: TripLayout, day: number): { day: number; full: boolean }[] =>
  layout.flatMap((stops, d) =>
    d === day ? [] : [{ day: d, full: stops.length >= MAX_STOPS_PER_DAY }],
  );

/**
 * Where keyboard focus goes once an edit is in, as ids to try in order: `more-D-I` is a stop's
 * "More" button, `swap-D-I` its "Show another place", `tab-D` the day's tab. `layout` is the
 * new one. A stop that leaves its day hands focus to the stop now in its place, else the tab
 */
export function focusAfterEdit(edit: Edit, layout: TripLayout): string[] {
  const { day, index } = edit;
  switch (edit.type) {
    case "up":
      return [`more-${day}-${index - 1}`];
    case "down":
      return [`more-${day}-${index + 1}`];
    case "swap":
      return [`swap-${day}-${index}`, `more-${day}-${index}`];
    case "remove":
    case "toDay":
      return index < (layout[day]?.length ?? 0) ? [`more-${day}-${index}`] : [`tab-${day}`];
  }
}
