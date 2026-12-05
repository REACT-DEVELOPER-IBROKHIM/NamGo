import type {
  CityEvent,
  LayoutStop,
  Meal,
  Sight,
  TripPrefs,
  TripStop,
  TripWarning,
} from "@namgo/shared";
import { fromMinutes } from "../opening-hours.ts";
import { DEFAULT_EVENT_MINUTES, DEFAULT_VISIT_MINUTES } from "./constants.ts";
import type { Reasons } from "./copy.ts";
import { times } from "./cost.ts";
import { distanceKm, travel } from "./geo.ts";
import { sightHours, sightPrice } from "./sights.ts";
import type { Visit } from "./timeline.ts";

/** A stop with every optional field empty */
export function stop(
  fields: Pick<TripStop, "kind" | "slug" | "title" | "reason"> & Partial<TripStop>,
): TripStop {
  const empty = {
    meal: null,
    at: null,
    dish: null,
    start: "00:00",
    minutes: 0,
    location: null,
    phone: null,
    cost: null,
    suggested: false,
    alternatives: [],
    travelNext: null,
    warnings: [],
  } satisfies Omit<TripStop, "kind" | "slug" | "title" | "reason">;
  return { ...empty, ...fields };
}

export function sightVisit(sight: Sight, copy: Reasons, people: number): Visit {
  return {
    pick: { kind: "sight", slug: sight.slug },
    kind: "sight",
    slug: sight.slug,
    title: sight.name,
    reason: copy.picked,
    // The sights API gives no visit length
    minutes: DEFAULT_VISIT_MINUTES,
    location: sight.location?.coordinates ?? null,
    hours: sightHours(sight),
    runsOn: () => true,
    cost: times(sightPrice(sight), people),
  };
}

export function eventVisit(event: CityEvent, copy: Reasons): Visit {
  return {
    pick: { kind: "event", slug: event.slug },
    kind: "event",
    slug: event.slug,
    title: event.title,
    reason: event.category === "festival" ? copy.festival : copy.picked,
    minutes: event.minutes ?? DEFAULT_EVENT_MINUTES,
    location: event.location?.coordinates ?? null,
    hours: null,
    runsOn: (date) => event.startDate <= date && date <= event.endDate,
    cost: null,
  };
}

export function visitStop(visit: Visit, start: number, warnings: TripWarning[]): TripStop {
  return stop({
    kind: visit.kind,
    slug: visit.slug,
    title: visit.title,
    reason: visit.reason,
    start: fromMinutes(start),
    minutes: visit.minutes,
    location: visit.location,
    cost: visit.cost,
    warnings,
  });
}

export function restStop(start: number, minutes: number, copy: Reasons): TripStop {
  return stop({
    kind: "rest",
    slug: null,
    title: copy.restTitle,
    reason: copy.rest,
    start: fromMinutes(start),
    minutes,
  });
}

/**
 * Sets each located stop's travel to the next located one. Rest happens wherever the visitor is,
 * so travel runs past it to the next place. Under a minute (the same point) is no travel at all
 */
export function linkTravel(stops: TripStop[], prefs: TripPrefs) {
  stops.forEach((current, i) => {
    const next = stops.slice(i + 1).find((s) => s.kind !== "rest");
    if (current.location && next?.location) {
      const ride = travel(distanceKm(current.location, next.location), prefs);
      current.travelNext = ride.minutes < 1 ? null : ride;
    }
  });
}

/** The warnings for an `isOpenDuring` answer: false is closed and null is unknown */
export function hoursWarnings(open: boolean | null): TripWarning[] {
  if (open === null) return ["hours_unknown"];
  return open ? [] : ["closed"];
}

/** The stop without its text, as the phone and share links store it */
export function layoutStop(stop: TripStop): LayoutStop {
  if (stop.kind === "rest") return { kind: "rest" };
  const slug = stop.slug as string;
  if (stop.kind !== "meal") return { kind: stop.kind, slug };
  return {
    kind: "meal",
    meal: stop.meal as Meal,
    at: stop.at as "restaurant" | "hotel",
    slug,
    ...(stop.dish && { dish: stop.dish.slug }),
    ...(stop.suggested && { suggested: true }),
  };
}
