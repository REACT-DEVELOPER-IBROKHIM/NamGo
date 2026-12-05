import type {
  Dish,
  Hotel,
  Meal,
  RestaurantSummary,
  Trip,
  TripBudget,
  TripPick,
  TripPrefs,
  TripStop,
  UnplacedReason,
} from "@namgo/shared";
import { fromMinutes, isOpenDuring, toMinutes } from "../opening-hours.ts";
import { MEAL_BANDS } from "./constants.ts";
import type { Reasons } from "./copy.ts";
import { times } from "./cost.ts";
import { distanceKm } from "./geo.ts";
import { hoursWarnings, stop } from "./stops.ts";
import type { Block } from "./timeline.ts";

/** Suggestions this close to the stop before the meal rank first */
const NEAR_KM = 1.5;
/** Other restaurants offered for Swap on a suggested meal */
const ALTERNATIVES = 3;

/** One day's fixed blocks and the sights and events already placed on it */
export type MealDay = { date: string; blocks: Block[]; visits: TripStop[] };

export type MealInput = {
  days: MealDay[];
  /** Picked dishes and restaurants, in pick order */
  dishes: Dish[];
  picked: RestaurantSummary[];
  /** Every restaurant the planner may use */
  restaurants: RestaurantSummary[];
  hotel: Hotel | null;
  base: [number, number];
  prefs: TripPrefs;
  copy: Reasons;
  unplaced: Trip["unplaced"];
};

/** A meal block on one day, and the stop that fills it */
export type Slot = {
  day: number;
  date: string;
  meal: Meal;
  start: number;
  minutes: number;
  stop: TripStop | null;
};

const isMeal = (block: Block): block is Block & { name: Meal } =>
  block.name === "breakfast" || block.name === "lunch" || block.name === "dinner";

/**
 * Fills each day's meal blocks: breakfast at the hotel, then picked dishes and picked
 * restaurants in pick order, then a suggestion for each meal still empty. Returns each day's
 * meal stops; a meal with nothing to put in it is left out.
 */
export function planMeals(input: MealInput): TripStop[][] {
  const { days, hotel, prefs, copy, unplaced } = input;
  const slots: Slot[] = days.flatMap((day, i) =>
    day.blocks.filter(isMeal).map((block) => ({
      day: i,
      date: day.date,
      meal: block.name,
      start: block.start,
      minutes: block.end - block.start,
      stop: null,
    })),
  );

  for (const slot of slots) {
    if (slot.meal === "breakfast" && hotel) slot.stop = breakfastStop(hotel, slot, copy);
  }

  /** Where the visitor is just before the slot: the last located stop that day, or the base */
  const from = (slot: Slot): [number, number] => {
    const meals = slots.flatMap((s) => (s.day === slot.day && s.stop ? [s.stop] : []));
    const before = [...days[slot.day].visits, ...meals]
      .filter((s) => s.location && toMinutes(s.start) + s.minutes <= slot.start)
      .sort((a, b) => toMinutes(a.start) + a.minutes - (toMinutes(b.start) + b.minutes));
    return before.at(-1)?.location ?? input.base;
  };
  const inTrip = (r: RestaurantSummary) =>
    slots.some((s) => s.stop?.at === "restaurant" && s.stop.slug === r.slug);
  const free = (meals: Meal[]) =>
    slots.filter((s) => !s.stop && s.meal !== "breakfast" && meals.includes(s.meal));
  const meal = (r: RestaurantSummary, slot: Slot, fields: Partial<TripStop> & { reason: string }) =>
    mealStop(r, slot, prefs, fields);

  for (const dish of input.dishes) {
    const pick: TripPick = { kind: "dish", slug: dish.slug };
    const places = servingPlaces(dish, input.restaurants);
    if (places.length === 0) {
      unplaced.push({ pick, reason: "not_available" });
      continue;
    }
    const reason = fill(free(dish.meal), (slot) => {
      const open = places.filter((r) => openFor(r, slot) !== false);
      if (open.length === 0) return null;
      // A place not yet on the trip comes first; one already on it only when no other is open
      const fresh = open.filter((r) => !inTrip(r));
      const place = nearest(fresh.length > 0 ? fresh : open, from(slot));
      return meal(place, slot, {
        reason: dishReason(dish, place, copy),
        dish: { slug: dish.slug, name: dish.name },
      });
    });
    if (reason) unplaced.push({ pick, reason });
  }

  for (const restaurant of input.picked) {
    const reason = fill(free(["lunch", "dinner"]), (slot) =>
      openFor(restaurant, slot) === false ? null : meal(restaurant, slot, { reason: copy.picked }),
    );
    if (reason) unplaced.push({ pick: { kind: "restaurant", slug: restaurant.slug }, reason });
  }

  // Swap alternatives aren't chosen here: they come with the final timing (keep-order), which
  // leaves out every restaurant in the finished trip
  const used = new Set<string>();
  for (const s of slots) if (s.stop?.at === "restaurant" && s.stop.slug) used.add(s.stop.slug);
  for (const slot of free(["lunch", "dinner"])) {
    const [first] = suggestions(input.restaurants, used, slot, from(slot), prefs);
    if (!first) continue;
    used.add(first.slug);
    slot.stop = meal(first, slot, {
      reason: copy.suggested(first.rating.average),
      suggested: true,
    });
  }

  return days.map((_, i) => slots.flatMap((s) => (s.day === i && s.stop ? [s.stop] : [])));
}

/**
 * Puts a stop in the first slot `choose` accepts. Returns why it couldn't: `no_room` with no
 * free slot at all, `closed` when every free slot was refused.
 */
function fill(slots: Slot[], choose: (slot: Slot) => TripStop | null): UnplacedReason | null {
  if (slots.length === 0) return "no_room";
  for (const slot of slots) {
    const chosen = choose(slot);
    if (chosen) {
      slot.stop = chosen;
      return null;
    }
  }
  return "closed";
}

/** Known places in the dish's own order, then any other with a matching cuisine */
function servingPlaces(dish: Dish, restaurants: RestaurantSummary[]) {
  const known = dish.served_at.flatMap((slug) => restaurants.find((r) => r.slug === slug) ?? []);
  const byCuisine = restaurants.filter((r) => !known.includes(r) && matchedCuisine(dish, r));
  return [...known, ...byCuisine];
}

/** The dish's cuisine the restaurant matches, as the dish spells it; null when none does */
function matchedCuisine(dish: Dish, restaurant: RestaurantSummary) {
  const cuisines = restaurant.cuisines.map((c) => c.toLowerCase());
  return dish.served_by_cuisine.find((c) => cuisines.includes(c.toLowerCase())) ?? null;
}

/**
 * Why a dish is at a restaurant. "Serves" only when the restaurant is on the dish's own list;
 * a cuisine match says it usually has the dish; any other place is the visitor's own choice
 */
export function dishReason(dish: Dish, restaurant: RestaurantSummary, copy: Reasons) {
  if (dish.served_at.includes(restaurant.slug)) return copy.serves(dish.name);
  const cuisine = matchedCuisine(dish, restaurant);
  return cuisine === null ? copy.picked : copy.usuallyHas(dish.name, cuisine);
}

/** Open for the whole meal; null when the hours are unknown, which counts as open */
function openFor(restaurant: RestaurantSummary, slot: Slot) {
  return isOpenDuring(restaurant.opening_hours, slot.date, slot.start, slot.minutes);
}

const bySlug = (a: RestaurantSummary, b: RestaurantSummary) =>
  a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;

function nearest(restaurants: RestaurantSummary[], here: [number, number]) {
  const distance = (r: RestaurantSummary) => distanceKm(here, r.location.coordinates);
  return [...restaurants].sort((a, b) => distance(a) - distance(b) || bySlug(a, b))[0];
}

/** The price range overlaps the budget band by more than a shared edge */
function inBudget(restaurant: RestaurantSummary, budget: TripBudget) {
  const { min, max } = restaurant.price;
  if (max === null) return false;
  const [low, high] = MEAL_BANDS[budget];
  return (min ?? 0) < high && low < max;
}

/**
 * Restaurants that may be suggested for the slot, best first: not in `used`, in the budget and
 * open for the whole meal. `here` is where the visitor is just before it
 */
export function suggestions(
  restaurants: RestaurantSummary[],
  used: Set<string>,
  slot: Slot,
  here: [number, number],
  prefs: TripPrefs,
) {
  return restaurants
    .filter((r) => !used.has(r.slug) && inBudget(r, prefs.budget) && openFor(r, slot) !== false)
    .sort(bySuggestion(here));
}

/** The slugs offered for Swap on a suggested meal */
export const alternatives = (others: RestaurantSummary[]) =>
  others.slice(0, ALTERNATIVES).map((r) => r.slug);

/** Near the stop before first, then best rated (unrated last), then by slug */
function bySuggestion(here: [number, number]) {
  const far = (r: RestaurantSummary) =>
    distanceKm(here, r.location.coordinates) > NEAR_KM ? 1 : 0;
  // Ratings run from 0 to 5, so -1 puts unrated places last
  const rating = (r: RestaurantSummary) => r.rating.average ?? -1;
  return (a: RestaurantSummary, b: RestaurantSummary) =>
    far(a) - far(b) || rating(b) - rating(a) || bySlug(a, b);
}

/** A meal at a restaurant. Flagged `closed` or `hours_unknown` by its hours for the slot */
export function mealStop(
  restaurant: RestaurantSummary,
  slot: Slot,
  prefs: TripPrefs,
  fields: Partial<TripStop> & { reason: string },
): TripStop {
  return stop({
    kind: "meal",
    slug: restaurant.slug,
    meal: slot.meal,
    at: "restaurant",
    title: restaurant.name,
    start: fromMinutes(slot.start),
    minutes: slot.minutes,
    location: restaurant.location.coordinates,
    phone: restaurant.contacts.phone,
    cost: times(restaurant.price, prefs.people),
    warnings: hoursWarnings(openFor(restaurant, slot)),
    ...fields,
  });
}

export function breakfastStop(hotel: Hotel, slot: Slot, copy: Reasons): TripStop {
  return stop({
    kind: "meal",
    slug: hotel.slug,
    meal: "breakfast",
    at: "hotel",
    title: copy.breakfastTitle,
    reason: copy.breakfast,
    start: fromMinutes(slot.start),
    minutes: slot.minutes,
    location: hotel.location.coordinates,
    phone: hotel.contacts.phone,
  });
}
