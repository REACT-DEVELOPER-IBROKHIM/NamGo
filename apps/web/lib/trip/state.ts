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
      if (stop.dish) add({ kind: "dish", slug: stop.dish });
      if (stop.at === "restaurant" && !stop.suggested) add({ kind: "restaurant", slug: stop.slug });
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

/** What came back from storage, or an empty trip when it isn't the right shape */
export function sanitize(persisted: unknown): TripState {
  if (!isObject(persisted)) return EMPTY_TRIP;
  const { picks, prefs, layout, trip, tripLocale, stale } = persisted;
  if (!Array.isArray(picks) || !picks.every(isPick)) return EMPTY_TRIP;
  if (prefs !== null && !isObject(prefs)) return EMPTY_TRIP;
  if (layout !== null && !(Array.isArray(layout) && layout.every(Array.isArray))) {
    return EMPTY_TRIP;
  }
  if (trip !== null && !(isObject(trip) && trip.version === 1)) return EMPTY_TRIP;
  return {
    picks,
    prefs: prefs as TripPrefs | null,
    layout: layout as TripLayout | null,
    trip: trip as Trip | null,
    tripLocale:
      tripLocale === "uz" || tripLocale === "ru" || tripLocale === "en" ? tripLocale : null,
    stale: stale === true,
  };
}
