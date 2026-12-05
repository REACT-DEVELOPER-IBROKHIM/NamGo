import type { TripBudget, TripPace } from "@namgo/shared";

/** The planner's default base, in GeoJSON order: [lng, lat] */
export const CITY_CENTRE: [number, number] = [71.648, 41.008];

/** What one person spends on one meal, in so'm */
export const MEAL_BANDS: Record<TripBudget, [number, number]> = {
  economy: [0, 60_000],
  mid: [60_000, 150_000],
  premium: [150_000, Infinity],
};

/** One hotel night, in so'm */
export const HOTEL_BANDS: Record<TripBudget, [number, number]> = {
  economy: [0, 400_000],
  mid: [400_000, 900_000],
  premium: [900_000, Infinity],
};

/** When a day runs, in minutes since midnight, and how many visits fit. Meals don't count */
export const PACES: Record<TripPace, { start: number; end: number; visits: number }> = {
  relaxed: { start: 10 * 60, end: 18 * 60, visits: 3 },
  normal: { start: 9 * 60 + 30, end: 20 * 60, visits: 4 },
  busy: { start: 9 * 60, end: 21 * 60, visits: 6 },
};

export type BlockName = "breakfast" | "lunch" | "dinner" | "rest";

/** Fixed parts of each day; start is minutes since midnight */
export const BLOCKS: Record<BlockName, { start: number; minutes: number }> = {
  breakfast: { start: 8 * 60 + 30, minutes: 45 },
  lunch: { start: 12 * 60 + 30, minutes: 60 },
  rest: { start: 14 * 60, minutes: 90 },
  dinner: { start: 18 * 60 + 30, minutes: 75 },
};

export const DEFAULT_VISIT_MINUTES = 60;
export const DEFAULT_EVENT_MINUTES = 120;

export const LIMITS = { days: 7, people: 10, picks: 40, bodyBytes: 32 * 1024 };
