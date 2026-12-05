import type { LayoutStop, TripLayout, TripPick } from "@namgo/shared";

export const MAX_STOPS_PER_DAY = 12;

// Every edit returns a new layout, or the same one when the move can't be made

const replaceDay = (layout: TripLayout, day: number, stops: LayoutStop[]): TripLayout =>
  layout.map((d, i) => (i === day ? stops : d));

const swapStops = (layout: TripLayout, day: number, a: number, b: number): TripLayout => {
  const stops = layout[day];
  if (!stops?.[a] || !stops[b]) return layout;
  const next = [...stops];
  [next[a], next[b]] = [stops[b], stops[a]];
  return replaceDay(layout, day, next);
};

export const moveUp = (layout: TripLayout, day: number, index: number): TripLayout =>
  swapStops(layout, day, index, index - 1);

export const moveDown = (layout: TripLayout, day: number, index: number): TripLayout =>
  swapStops(layout, day, index, index + 1);

/** Appends the stop to the other day */
export function moveToDay(
  layout: TripLayout,
  day: number,
  index: number,
  toDay: number,
): TripLayout {
  const stop = layout[day]?.[index];
  const target = layout[toDay];
  if (!stop || !target || toDay === day || target.length >= MAX_STOPS_PER_DAY) return layout;
  return layout.map((d, i) => {
    if (i === day) return d.filter((_, j) => j !== index);
    if (i === toDay) return [...d, stop];
    return d;
  });
}

export function removeStop(layout: TripLayout, day: number, index: number): TripLayout {
  const stops = layout[day];
  if (!stops?.[index]) return layout;
  return replaceDay(
    layout,
    day,
    stops.filter((_, i) => i !== index),
  );
}

/** Another restaurant for a meal; the meal, dish and suggested flag stay */
export function swapRestaurant(
  layout: TripLayout,
  day: number,
  index: number,
  slug: string,
): TripLayout {
  const stops = layout[day];
  const stop = stops?.[index];
  if (!stops || stop?.kind !== "meal" || stop.at !== "restaurant") return layout;
  return replaceDay(
    layout,
    day,
    stops.map((s, i) => (i === index ? { ...stop, slug } : s)),
  );
}

/** The pick that removing this stop should also remove from the picks */
export function pickOfStop(stop: LayoutStop): TripPick | null {
  if (stop.kind === "sight" || stop.kind === "event") return { kind: stop.kind, slug: stop.slug };
  if (stop.kind === "meal") {
    if (stop.dish) return { kind: "dish", slug: stop.dish };
    if (stop.at === "restaurant" && !stop.suggested) return { kind: "restaurant", slug: stop.slug };
  }
  return null;
}
