import type {
  Dish,
  Hotel,
  LayoutStop,
  Meal,
  RestaurantSummary,
  Trip,
  TripDay,
  TripLayout,
  TripPick,
  TripPrefs,
  TripStop,
  TripWarning,
} from "@namgo/shared";
import { toMinutes } from "../opening-hours.ts";
import type { Catalog } from "./catalog.ts";
import { BLOCKS, PACES } from "./constants.ts";
import type { Reasons } from "./copy.ts";
import { distanceKm, travel } from "./geo.ts";
import {
  alternatives,
  breakfastStop,
  dishReason,
  mealStop,
  type Slot,
  suggestions,
} from "./meals.ts";
import { eventVisit, hoursWarnings, linkTravel, restStop, sightVisit, visitStop } from "./stops.ts";
import { addDays, type Block, dayBlocks, openFor, type Visit } from "./timeline.ts";

export type KeepOrderInput = {
  catalog: Catalog;
  layout: TripLayout;
  /** The picked hotel, if any: the only pick keep-order mode reads */
  hotel: Hotel | null;
  base: [number, number];
  prefs: TripPrefs;
  copy: Reasons;
  unplaced: Trip["unplaced"];
};

type MealLayout = Extract<LayoutStop, { kind: "meal" }>;

/** A layout stop found in the catalog, ready to be timed */
type Item =
  | { kind: "visit"; visit: Visit; startTime: number | null }
  | { kind: "meal"; layout: MealLayout; restaurant: RestaurantSummary; dish: Dish | null }
  | { kind: "hotel"; meal: Meal; hotel: Hotel }
  | { kind: "rest" };

/**
 * Times a saved layout in the visitor's own order. Nothing is moved: a stop that is closed at
 * its time keeps its place and is flagged. Stops missing from the catalog are not available.
 */
export function keepOrder(input: KeepOrderInput): TripDay[] {
  const { prefs } = input;
  const layout = input.layout.slice(0, prefs.days);
  // Every restaurant in the finished trip, so Swap never offers one already on the plan
  const used = new Set(
    layout.flat().flatMap((s) => (s.kind === "meal" && s.at === "restaurant" ? [s.slug] : [])),
  );

  const days = Array.from({ length: prefs.days }, (_, day) => {
    const date = addDays(prefs.startDate, day);
    const items = (layout[day] ?? []).flatMap((s) => resolve(s, input));
    const stops = timeDay(day, date, items, used, input);
    linkTravel(stops, prefs);
    return { date, stops };
  });
  reportCut(input.layout.slice(prefs.days), layout, input.unplaced);
  return days;
}

/**
 * Stops on days the trip no longer has (fewer `days` than the layout) have no room. A meal is
 * reported as its dish when it has one, else as its restaurant (unless the app suggested it); hotel breakfast and rest aren't
 * picks, so they are left out. Nothing is reported twice, or when it is still on a kept day.
 */
function reportCut(cut: TripLayout, kept: TripLayout, unplaced: Trip["unplaced"]) {
  const pickOf = (saved: LayoutStop): TripPick | null => {
    if (saved.kind === "rest") return null;
    if (saved.kind !== "meal") return { kind: saved.kind, slug: saved.slug };
    if (saved.dish !== undefined) return { kind: "dish", slug: saved.dish };
    if (saved.suggested === true) return null;
    return saved.at === "restaurant" ? { kind: "restaurant", slug: saved.slug } : null;
  };
  const key = (pick: TripPick) => `${pick.kind}:${pick.slug}`;
  const seen = new Set(
    [...kept.flat().flatMap((saved) => pickOf(saved) ?? []), ...unplaced.map((u) => u.pick)].map(
      key,
    ),
  );
  for (const pick of cut.flat().flatMap((saved) => pickOf(saved) ?? [])) {
    if (seen.has(key(pick))) continue;
    seen.add(key(pick));
    unplaced.push({ pick, reason: "no_room" });
  }
}

/** The layout stop as found in the catalog, or nothing when it is gone */
function resolve(saved: LayoutStop, input: KeepOrderInput): Item[] {
  const { catalog, copy, prefs } = input;
  const missing = (pick: TripPick) => {
    const known = input.unplaced.some(
      (u) => u.pick.kind === pick.kind && u.pick.slug === pick.slug,
    );
    if (!known) input.unplaced.push({ pick, reason: "not_available" });
    return [];
  };

  if (saved.kind === "rest") return [{ kind: "rest" }];
  if (saved.kind !== "meal") {
    const { kind, slug } = saved;
    const sight = kind === "sight" ? catalog.sights.get(slug) : undefined;
    const event = kind === "event" ? catalog.events.get(slug) : undefined;
    if (sight) {
      return [{ kind: "visit", visit: sightVisit(sight, copy, prefs.people), startTime: null }];
    }
    if (!event) return missing({ kind, slug });
    const startTime = event.startTime ? toMinutes(event.startTime) : null;
    return [{ kind: "visit", visit: eventVisit(event, copy), startTime }];
  }
  if (saved.at === "hotel") {
    if (input.hotel?.slug !== saved.slug) return missing({ kind: "hotel", slug: saved.slug });
    return [{ kind: "hotel", meal: saved.meal, hotel: input.hotel }];
  }

  const restaurant = catalog.restaurants.find((r) => r.slug === saved.slug);
  if (!restaurant) return missing({ kind: "restaurant", slug: saved.slug });
  let dish: Dish | null = null;
  if (saved.dish !== undefined) {
    dish = catalog.dishes.get(saved.dish) ?? null;
    if (!dish) missing({ kind: "dish", slug: saved.dish });
  }
  return [{ kind: "meal", layout: saved, restaurant, dish }];
}

function locationOf(item: Item): [number, number] | null {
  if (item.kind === "visit") return item.visit.location;
  if (item.kind === "meal") return item.restaurant.location.coordinates;
  if (item.kind === "hotel") return item.hotel.location.coordinates;
  return null;
}

/**
 * Runs a day's stops in order from the pace start, or from breakfast when the day opens with it.
 * Each stop starts after the one before plus the travel from the last located stop, and no
 * earlier than its meal or rest block. An event with a start time always starts then, flagged
 * `late` when the visitor can't get there in time. After breakfast the day carries
 * on from the pace start at the earliest. Auto plans are timed here too, so this is the only
 * place a trip's times come from.
 */
function timeDay(
  day: number,
  date: string,
  items: Item[],
  used: Set<string>,
  input: KeepOrderInput,
): TripStop[] {
  const { prefs, copy } = input;
  const first = items[0];
  const breakfastFirst =
    (first?.kind === "meal" && first.layout.meal === "breakfast") ||
    (first?.kind === "hotel" && first.meal === "breakfast");
  let cursor = breakfastFirst ? BLOCKS.breakfast.start : PACES[prefs.pace].start;
  let from: [number, number] | null = null;
  const stops: TripStop[] = [];
  const gaps = emptyMeals(items, input);

  for (const item of items) {
    const location = locationOf(item);
    const arrive =
      cursor + (from && location ? travel(distanceKm(from, location), prefs).minutes : 0);

    let built: TripStop;
    if (item.kind === "rest") {
      built = restStop(Math.max(cursor, BLOCKS.rest.start), BLOCKS.rest.minutes, copy);
    } else if (item.kind === "visit") {
      // An event with a start time always keeps it, and is flagged when the visitor gets there late
      const start = item.startTime ?? clearOf(gaps, arrive, item.visit.minutes);
      // An event on a day it doesn't run is as good as closed
      const open = item.visit.runsOn(date) ? openFor(item.visit, date, start) : false;
      const late: TripWarning[] =
        stops.length > 0 && item.startTime !== null && arrive > item.startTime ? ["late"] : [];
      built = visitStop(item.visit, start, [...hoursWarnings(open), ...late]);
    } else {
      const meal = item.kind === "meal" ? item.layout.meal : item.meal;
      const slot: Slot = {
        day,
        date,
        meal,
        start: Math.max(arrive, BLOCKS[meal].start),
        minutes: BLOCKS[meal].minutes,
        stop: null,
      };
      built =
        item.kind === "hotel"
          ? breakfastStop(item.hotel, slot, copy)
          : restaurantMeal(item, slot, from ?? input.base, used, input);
    }

    stops.push(built);
    cursor = toMinutes(built.start) + built.minutes;
    // An early breakfast doesn't start the day early: visits still wait for the pace's start
    if (built.meal === "breakfast") cursor = Math.max(cursor, PACES[prefs.pace].start);
    if (location) from = location;
  }
  return stops;
}

/**
 * The lunch and dinner times of a day whose layout has no stop for them, placed as the auto
 * planner places them (after any fixed event). Visits keep clear of them, as they do in auto
 * mode, so the visitor still has time to eat
 */
function emptyMeals(items: Item[], input: KeepOrderInput): Block[] {
  const eaten = new Set(
    items.flatMap((item) =>
      item.kind === "meal" ? [item.layout.meal] : item.kind === "hotel" ? [item.meal] : [],
    ),
  );
  const events = items.flatMap((item): Block[] =>
    item.kind === "visit" && item.startTime !== null
      ? [{ name: "event", start: item.startTime, end: item.startTime + item.visit.minutes }]
      : [],
  );
  return dayBlocks(input.prefs, input.hotel !== null, events).filter(
    (block) => (block.name === "lunch" || block.name === "dinner") && !eaten.has(block.name),
  );
}

/** The first start at or after `start` that keeps the visit out of every gap */
function clearOf(gaps: Block[], start: number, minutes: number) {
  let at = start;
  for (const gap of gaps) if (at < gap.end && gap.start < at + minutes) at = gap.end;
  return at;
}

/** A saved restaurant meal; a suggested one gets fresh alternatives ranked from `here` */
function restaurantMeal(
  item: Extract<Item, { kind: "meal" }>,
  slot: Slot,
  here: [number, number],
  used: Set<string>,
  input: KeepOrderInput,
): TripStop {
  const { restaurant, dish } = item;
  const { copy, prefs } = input;
  const suggested = item.layout.suggested === true;
  const others = suggested ? suggestions(input.catalog.restaurants, used, slot, here, prefs) : [];
  const reason = dish
    ? dishReason(dish, restaurant, copy)
    : suggested
      ? copy.suggested(restaurant.rating.average)
      : copy.picked;
  return mealStop(restaurant, slot, prefs, {
    reason,
    dish: dish && { slug: dish.slug, name: dish.name },
    suggested,
    alternatives: alternatives(others),
  });
}
