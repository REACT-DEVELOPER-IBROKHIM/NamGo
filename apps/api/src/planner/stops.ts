import type { LayoutStop, Meal, TripStop, TripWarning } from "@namgo/shared";
import { fromMinutes } from "../opening-hours.ts";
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
