import type { Trip, TripLayout, TripPick, TripPickKind, TripPrefs } from "@namgo/shared";
// Type only: actions.ts is server code and must not load under node --test
import type { Locale } from "../i18n/config.ts";
import type { ArrangeResult } from "./actions.ts";

export const MAX_PICKS = 40;

export type TripState = {
  picks: TripPick[];
  prefs: TripPrefs | null;
  layout: TripLayout | null;
  trip: Trip | null;
  /** The language `trip` is in */
  tripLocale: Locale | null;
  /** Picks changed after the last arrange */
  stale: boolean;
};

export const EMPTY_TRIP: TripState = {
  picks: [],
  prefs: null,
  layout: null,
  trip: null,
  tripLocale: null,
  stale: false,
};

export const defaultPrefs = (today: string): TripPrefs => ({
  startDate: today,
  days: 2,
  people: 2,
  withKids: false,
  withElders: false,
  pace: "normal",
  budget: "mid",
  vegetarian: false,
  interests: [],
});

const same = (a: TripPick, b: TripPick) => a.kind === b.kind && a.slug === b.slug;

export const hasPick = (picks: TripPick[], pick: TripPick): boolean =>
  picks.some((p) => same(p, pick));

/** Adds or removes a pick. One hotel at a time; the 41st pick is refused */
export function togglePick(state: TripState, pick: TripPick): TripState {
  const stale = state.layout ? true : state.stale;
  if (hasPick(state.picks, pick)) {
    return { ...state, picks: state.picks.filter((p) => !same(p, pick)), stale };
  }
  const kept = pick.kind === "hotel" ? state.picks.filter((p) => p.kind !== "hotel") : state.picks;
  if (kept.length >= MAX_PICKS) return state;
  return { ...state, picks: [...kept, pick], stale };
}

export function applyArrange(
  state: TripState,
  result: ArrangeResult,
  picks?: TripPick[],
): TripState {
  if (!result.ok) return state;
  return {
    ...state,
    ...(picks ? { picks } : {}),
    trip: result.trip,
    layout: result.trip.layout,
    tripLocale: result.locale,
    stale: false,
  };
}

/** The picks that would produce this layout, for "Copy to my trip" */
export function picksFromLayout(layout: TripLayout, hotel: string | null): TripPick[] {
  const picks: TripPick[] = [];
  const add = (pick: TripPick) => {
    if (!hasPick(picks, pick)) picks.push(pick);
  };
  for (const stop of layout.flat()) {
    if (stop.kind === "sight" || stop.kind === "event") add({ kind: stop.kind, slug: stop.slug });
    else if (stop.kind === "meal") {
      // The API chose the restaurant to serve the dish, so a dish meal is only the dish pick
      if (stop.dish) add({ kind: "dish", slug: stop.dish });
      else if (stop.at === "restaurant" && !stop.suggested) {
        add({ kind: "restaurant", slug: stop.slug });
      }
    }
  }
  if (hotel) add({ kind: "hotel", slug: hotel });
  return picks;
}

const KINDS: TripPickKind[] = ["sight", "event", "dish", "restaurant", "hotel"];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isPick = (value: unknown): value is TripPick =>
  isObject(value) && typeof value.slug === "string" && KINDS.includes(value.kind as TripPickKind);

const isString = (v: unknown): v is string => typeof v === "string";
const isInt = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

const isPrefs = (v: unknown): v is TripPrefs =>
  isObject(v) &&
  isString(v.startDate) &&
  /^\d{4}-\d{2}-\d{2}$/.test(v.startDate) &&
  isInt(v.days, 1, 7) &&
  isInt(v.people, 1, 10) &&
  typeof v.withKids === "boolean" &&
  typeof v.withElders === "boolean" &&
  typeof v.vegetarian === "boolean" &&
  (v.pace === "relaxed" || v.pace === "normal" || v.pace === "busy") &&
  (v.budget === "economy" || v.budget === "mid" || v.budget === "premium") &&
  Array.isArray(v.interests) &&
  v.interests.every(isString);

const isStop = (v: unknown): boolean => {
  if (!isObject(v)) return false;
  if (v.kind === "rest") return true;
  if (v.kind === "sight" || v.kind === "event") return isString(v.slug);
  if (v.kind === "meal") return isString(v.meal) && isString(v.at) && isString(v.slug);
  return false;
};

const isLayout = (v: unknown): v is TripLayout =>
  Array.isArray(v) && v.every((day) => Array.isArray(day) && day.every(isStop));

/** What came back from storage, or an empty trip when it isn't the right shape */
export function sanitize(persisted: unknown): TripState {
  if (!isObject(persisted)) return EMPTY_TRIP;
  const { picks, prefs, layout, trip, tripLocale, stale } = persisted;
  if (!Array.isArray(picks) || !picks.every(isPick)) return EMPTY_TRIP;
  if (layout !== null && !isLayout(layout)) return EMPTY_TRIP;
  if (
    trip !== null &&
    !(isObject(trip) && trip.version === 1 && Array.isArray(trip.days) && isLayout(trip.layout))
  ) {
    return EMPTY_TRIP;
  }
  if (prefs !== null && !isObject(prefs)) return EMPTY_TRIP;
  return {
    picks: picks.slice(0, MAX_PICKS),
    prefs: isPrefs(prefs) ? prefs : null,
    layout: layout as TripLayout | null,
    trip: trip as Trip | null,
    tripLocale:
      tripLocale === "uz" || tripLocale === "ru" || tripLocale === "en" ? tripLocale : null,
    stale: stale === true,
  };
}
