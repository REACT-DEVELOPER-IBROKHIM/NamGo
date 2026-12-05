import type {
  ArrangeRequest,
  CityEvent,
  Dish,
  Hotel,
  Locale,
  RestaurantSummary,
  Sight,
  Trip,
  TripDay,
  TripPick,
  TripPrefs,
  TripStop,
  UnplacedReason,
} from "@namgo/shared";
import { toMinutes } from "../opening-hours.ts";
import type { Catalog } from "./catalog.ts";
import { CITY_CENTRE, PACES } from "./constants.ts";
import { type Reasons, reasons } from "./copy.ts";
import { tripCost } from "./cost.ts";
import { distanceKm } from "./geo.ts";
import { keepOrder } from "./keep-order.ts";
import { planMeals } from "./meals.ts";
import { eventVisit, layoutStop, restStop, sightVisit, visitStop } from "./stops.ts";
import { addDays, type Block, dayBlocks, hoursAllow, scheduleDay, type Visit } from "./timeline.ts";

type Unplaced = Trip["unplaced"];

/** The picks found in the catalog, by kind, in pick order */
type Picks = {
  sights: Sight[];
  events: CityEvent[];
  dishes: Dish[];
  restaurants: RestaurantSummary[];
  hotel: Hotel | null;
};

/** One trip day while it is being planned */
type PlanDay = {
  date: string;
  /** Events with a start time, already fixed on the timeline */
  fixed: { visit: Visit; start: number }[];
  blocks: Block[];
  /** Flexible visits in the order the timeline tries them */
  visits: Visit[];
};

/**
 * Turns a visitor's picks into timed days. Pure and deterministic: ties are broken by slug.
 * Catalog contents are already in `locale`; only the planner's own reasons are written here.
 * With a saved `layout`, keeps the visitor's order and reads no pick but the hotel.
 */
export function arrange(catalog: Catalog, request: ArrangeRequest, locale: Locale): Trip {
  const { prefs } = request;
  const copy = reasons(locale);
  const unplaced: Unplaced = [];

  if (request.layout) {
    const hotels = request.picks.filter((pick) => pick.kind === "hotel");
    const { hotel } = resolvePicks(catalog, hotels, unplaced);
    const base = hotel?.location.coordinates ?? CITY_CENTRE;
    const layout = request.layout;
    const days = keepOrder({ catalog, layout, hotel, base, prefs, copy, unplaced });
    return trip(days, hotel, unplaced, prefs);
  }

  const picks = resolvePicks(catalog, request.picks, unplaced);
  const base = picks.hotel?.location.coordinates ?? CITY_CENTRE;

  const days = planDays(prefs, picks, copy, unplaced);
  const sights = sortByBearing(
    picks.sights.map((sight) => sightVisit(sight, copy, prefs.people)),
    base,
  );
  spreadSights(days, sights, prefs, unplaced);
  for (const day of days) day.visits = orderByNearest(day.visits, base);
  fitVisits(days, prefs, unplaced);

  const visitStops = days.map((day) => placedVisits(day, prefs));
  const mealStops = planMeals({
    days: days.map((day, i) => ({ date: day.date, blocks: day.blocks, visits: visitStops[i] })),
    dishes: picks.dishes,
    picked: picks.restaurants,
    restaurants: catalog.restaurants,
    hotel: picks.hotel,
    base,
    prefs,
    copy,
    unplaced,
  });
  // Auto mode only decides each day's stops and their order. The times, travel and warnings
  // come from timing that layout the same way a saved one is, so sending the layout back
  // gives the same plan
  const layout = days.map((day, i) =>
    dayOrder(day, [...visitStops[i], ...mealStops[i]], copy).map(layoutStop),
  );
  const hotel = picks.hotel;
  const tripDays = keepOrder({ catalog, layout, hotel, base, prefs, copy, unplaced });
  return trip(tripDays, hotel, unplaced, prefs);
}

/** The finished trip; the layout is always read back from the stops */
function trip(days: TripDay[], hotel: Hotel | null, unplaced: Unplaced, prefs: TripPrefs): Trip {
  return {
    version: 1,
    plannedBy: "auto",
    days,
    layout: days.map((day) => day.stops.map(layoutStop)),
    hotel: hotel && { slug: hotel.slug, name: hotel.name },
    unplaced,
    cost: tripCost(days, hotel, prefs),
  };
}

/** Step 1: drops repeated picks and looks up the rest; missing ones are not available */
function resolvePicks(catalog: Catalog, picks: TripPick[], unplaced: Unplaced): Picks {
  const found: Picks = { sights: [], events: [], dishes: [], restaurants: [], hotel: null };
  const seen = new Set<string>();
  for (const pick of picks) {
    const key = `${pick.kind}:${pick.slug}`;
    if (seen.has(key)) continue;
    seen.add(key);

    let ok = false;
    if (pick.kind === "sight") ok = add(found.sights, catalog.sights.get(pick.slug));
    if (pick.kind === "event") ok = add(found.events, catalog.events.get(pick.slug));
    if (pick.kind === "dish") ok = add(found.dishes, catalog.dishes.get(pick.slug));
    if (pick.kind === "restaurant") {
      const restaurant = catalog.restaurants.find((r) => r.slug === pick.slug);
      ok = add(found.restaurants, restaurant);
    }
    if (pick.kind === "hotel" && !found.hotel && catalog.hotel?.slug === pick.slug) {
      found.hotel = catalog.hotel;
      ok = true;
    }
    if (!ok) unplaced.push({ pick, reason: "not_available" });
  }
  return found;
}

function add<T>(list: T[], item: T | undefined) {
  if (item !== undefined) list.push(item);
  return item !== undefined;
}

/**
 * Steps 2 and 3: the trip's dates, each with its fixed blocks. An event with a start time is
 * fixed on the first trip day it runs. One without goes as a flexible visit on the first day it
 * runs that still has room, or has no room.
 */
function planDays(prefs: TripPrefs, picks: Picks, copy: Reasons, unplaced: Unplaced): PlanDay[] {
  const days: PlanDay[] = Array.from({ length: prefs.days }, (_, i) => ({
    date: addDays(prefs.startDate, i),
    fixed: [],
    blocks: [],
    visits: [],
  }));

  const timed = picks.events.filter((event) => event.startTime);
  const untimed = picks.events.filter((event) => !event.startTime);
  for (const event of [...timed, ...untimed]) {
    const visit = eventVisit(event, copy);
    const running = days.filter((d) => visit.runsOn(d.date));
    if (running.length === 0) {
      unplaced.push({ pick: visit.pick, reason: "not_on_dates" });
    } else if (event.startTime) {
      running[0].fixed.push({ visit, start: toMinutes(event.startTime) });
    } else {
      const day = running.find((d) => room(d, prefs) > 0);
      if (day) day.visits.push(visit);
      else unplaced.push({ pick: visit.pick, reason: "no_room" });
    }
  }

  for (const day of days) {
    day.fixed.sort((a, b) => a.start - b.start || bySlug(a.visit, b.visit));
    const events = day.fixed.map(
      ({ visit, start }): Block => ({
        name: "event",
        start,
        end: start + visit.minutes,
        location: visit.location,
      }),
    );
    day.blocks = dayBlocks(prefs, picks.hotel !== null, events);
  }
  return days;
}

/** Orders by slug, then kind, so a sight and an event sharing a slug still sort the same way */
function bySlug(a: Visit, b: Visit) {
  if (a.slug !== b.slug) return a.slug < b.slug ? -1 : 1;
  return a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0;
}

/** Step 4: sorts visits around the base like a clock hand, so neighbours share a day */
function sortByBearing(visits: Visit[], base: [number, number]) {
  const bearing = (v: Visit) =>
    v.location ? Math.atan2(v.location[1] - base[1], v.location[0] - base[0]) : Infinity;
  return [...visits].sort((a, b) => bearing(a) - bearing(b) || bySlug(a, b));
}

/** Visits a day still has room for, after its events */
function room(day: PlanDay, prefs: TripPrefs) {
  return Math.max(0, PACES[prefs.pace].visits - day.fixed.length - day.visits.length);
}

/**
 * Step 4: splits the sorted sights into consecutive runs, one per day, as evenly as each day's
 * room allows. Sights at the end of the list that don't fit anywhere have no room.
 */
function spreadSights(days: PlanDay[], sorted: Visit[], prefs: TripPrefs, unplaced: Unplaced) {
  const rooms = days.map((day) => room(day, prefs));
  const sizes = days.map(() => 0);
  const total = rooms.reduce((sum, n) => sum + n, 0);
  let left = Math.min(sorted.length, total);
  while (left > 0) {
    for (let i = 0; i < days.length && left > 0; i++) {
      if (sizes[i] < rooms[i]) {
        sizes[i]++;
        left--;
      }
    }
  }

  let next = 0;
  days.forEach((day, i) => {
    day.visits.push(...sorted.slice(next, next + sizes[i]));
    next += sizes[i];
  });
  for (const visit of sorted.slice(next)) unplaced.push({ pick: visit.pick, reason: "no_room" });
}

/** Step 4: each next visit is the closest to the last one, starting at the base. Unlocated go last */
function orderByNearest(visits: Visit[], base: [number, number]) {
  const left = visits.filter((v) => v.location).sort(bySlug);
  const ordered: Visit[] = [];
  let here = base;
  while (left.length > 0) {
    const distance = (v: Visit) => distanceKm(here, v.location as [number, number]);
    const nearest = left.reduce((best, v) => (distance(v) < distance(best) ? v : best));
    left.splice(left.indexOf(nearest), 1);
    ordered.push(nearest);
    here = nearest.location as [number, number];
  }
  return [...ordered, ...visits.filter((v) => !v.location).sort(bySlug)];
}

/**
 * Step 5: runs each day's timeline. A visit that fits nowhere that day moves to the end of the
 * next day with room where it fits (later days first, then earlier ones). Otherwise it is
 * unplaced: `closed` when its hours rule out every trip day, else `no_room`.
 */
function fitVisits(days: PlanDay[], prefs: TripPrefs, unplaced: Unplaced) {
  const fitsAtEnd = (day: PlanDay, visit: Visit) => {
    const { failed } = scheduleDay(day.date, [...day.visits, visit], day.blocks, prefs);
    return !failed.includes(visit);
  };

  days.forEach((day, i) => {
    const { failed } = scheduleDay(day.date, day.visits, day.blocks, prefs);
    day.visits = day.visits.filter((v) => !failed.includes(v));

    const others = [...days.slice(i + 1), ...days.slice(0, i)];
    for (const visit of failed) {
      const target = others.find(
        (d) => room(d, prefs) > 0 && visit.runsOn(d.date) && fitsAtEnd(d, visit),
      );
      if (target) {
        target.visits.push(visit);
        continue;
      }
      // Only known opening hours can rule a visit out; events and unknown hours never do
      const dates = days.map((d) => d.date).filter(visit.runsOn);
      const closed = visit.hours !== null && dates.every((date) => !hoursAllow(visit, date, prefs));
      const reason: UnplacedReason = closed ? "closed" : "no_room";
      unplaced.push({ pick: visit.pick, reason });
    }
  });
}

/** Step 5: the day's fixed events and scheduled visits as stops */
function placedVisits(day: PlanDay, prefs: TripPrefs): TripStop[] {
  return [
    ...day.fixed.map(({ visit, start }) => visitStop(visit, start, [])),
    ...scheduleDay(day.date, day.visits, day.blocks, prefs).placed.map(
      ({ visit, start, warnings }) => visitStop(visit, start, warnings),
    ),
  ];
}

/** Step 6: one day's stops and rest in the order the draft timeline puts them */
function dayOrder(day: PlanDay, placed: TripStop[], copy: Reasons): TripStop[] {
  const rest = day.blocks
    .filter((block) => block.name === "rest")
    .map((block) => restStop(block.start, block.end - block.start, copy));
  return [...placed, ...rest].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}
