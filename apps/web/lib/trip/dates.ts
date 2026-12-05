import type { CityEvent, TripTemplate } from "@namgo/shared";

const DAY_MS = 86_400_000;

// Date-only ISO strings parse as UTC midnight, so adding whole days is exact
/** The date n days after (or before, if negative) a YYYY-MM-DD date */
export const addDays = (date: string, n: number): string =>
  new Date(Date.parse(date) + n * DAY_MS).toISOString().slice(0, 10);

/** The last day of a trip, inclusive */
export const tripEnd = (startDate: string, days: number): string => addDays(startDate, days - 1);

/** Whether two date ranges share a day. Both ends are inclusive */
export const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string): boolean =>
  aStart <= bEnd && bStart <= aEnd;

/** Ready-made trips for these dates: a festival trip needs a featured event over the trip. Keeps `rank` order */
export function visibleTemplates(
  templates: TripTemplate[],
  events: Pick<CityEvent, "isFeatured" | "startDate" | "endDate">[],
  startDate: string,
  days: number,
): TripTemplate[] {
  const end = tripEnd(startDate, days);
  const festivalOn = events.some(
    (e) => e.isFeatured && overlaps(startDate, end, e.startDate, e.endDate),
  );
  return templates.filter((t) => !t.festival || festivalOn).sort((a, b) => a.rank - b.rank);
}

/** Where a copied trip starts: never in the past */
export const copyStart = (startDate: string, today: string): string =>
  startDate < today ? today : startDate;
