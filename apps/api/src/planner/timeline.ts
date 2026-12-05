import type { OpeningHours, TripPick, TripPrefs, TripStop, TripWarning } from "@namgo/shared";
import { isOpenDuring, toMinutes, weekdayOf } from "../opening-hours.ts";
import { BLOCKS, type BlockName, PACES } from "./constants.ts";
import { distanceKm, travel } from "./geo.ts";

/** A sight or event the planner places, with what the timeline needs to know */
export type Visit = {
  pick: TripPick;
  kind: "sight" | "event";
  slug: string;
  title: string;
  reason: string;
  minutes: number;
  location: [number, number] | null;
  /**
   * Opening hours, null when unknown. Events never have them. Sights get theirs from
   * `sightHours`, which gives null until the sights API has structured hours, so for now only
   * test/timeline.test.ts reaches the code that checks real hours
   */
  hours: OpeningHours | null;
  /** The trip dates the visit can go on */
  runsOn: (date: string) => boolean;
  /** For the whole party; null for events and for sights with no known price */
  cost: TripStop["cost"];
};

/**
 * A part of the day that visits schedule around. Times are minutes since midnight. A fixed
 * event may have a location, and visits then leave time to travel to and from it.
 */
export type Block = {
  name: BlockName | "event";
  start: number;
  end: number;
  location?: [number, number] | null;
};

export type Placed = { visit: Visit; start: number; warnings: TripWarning[] };

const overlaps = (a: { start: number; end: number }, start: number, end: number) =>
  start < a.end && a.start < end;

/**
 * The fixed blocks of one day, in time order. A lunch or dinner that clashes with a fixed event
 * starts when the event ends; breakfast or rest that clashes with one is dropped that day. Lunch
 * is dropped too when that pushes it into dinner, so meals never overlap.
 */
export function dayBlocks(prefs: TripPrefs, hasHotel: boolean, events: Block[]): Block[] {
  const clashes = (block: Block) => events.find((e) => overlaps(e, block.start, block.end));
  const block = (name: BlockName): Block => ({
    name,
    start: BLOCKS[name].start,
    end: BLOCKS[name].start + BLOCKS[name].minutes,
  });

  const afterEvents = (meal: Block): Block => {
    const event = clashes(meal);
    if (!event) return meal;
    return afterEvents({ ...meal, start: event.end, end: event.end + meal.end - meal.start });
  };
  const lunch = afterEvents(block("lunch"));
  const dinner = afterEvents(block("dinner"));
  const meals = lunch.end <= dinner.start ? [lunch, dinner] : [dinner];
  const optional: Block[] = [];
  if (hasHotel) optional.push(block("breakfast"));
  if (prefs.pace === "relaxed" || prefs.withElders) optional.push(block("rest"));
  const kept = optional.filter(
    (b) => !clashes(b) && !meals.some((meal) => overlaps(meal, b.start, b.end)),
  );

  return [...kept, ...meals, ...events].sort((a, b) => a.start - b.start);
}

/** Whether the visit is open for its whole length; null when its hours are unknown */
export function openFor(visit: Visit, date: string, start: number) {
  if (visit.kind === "event") return true;
  return isOpenDuring(visit.hours, date, start, visit.minutes);
}

function openingTime(visit: Visit, date: string) {
  const today = visit.hours?.[weekdayOf(date)];
  return today ? toMinutes(today.open) : null;
}

/**
 * The first start at or after `earliest` that is open, clear of every block and done in time.
 * A located event's block is widened by the travel between it and the visit, so the visitor can
 * get there from the visit before it and on to the visit after it. Meal blocks aren't widened.
 */
function firstStart(
  visit: Visit,
  date: string,
  earliest: number,
  blocks: Block[],
  prefs: TripPrefs,
): number | null {
  const buffer = (block: Block) =>
    block.location && visit.location
      ? travel(distanceKm(block.location, visit.location), prefs).minutes
      : 0;
  const busy = blocks.map((b) => ({ start: b.start - buffer(b), end: b.end + buffer(b) }));
  const opens = openingTime(visit, date);
  const candidates = [
    earliest,
    ...(opens !== null && opens > earliest ? [opens] : []),
    ...busy.map((b) => b.end).filter((end) => end > earliest),
  ].sort((a, b) => a - b);

  return (
    candidates.find((start) => {
      const end = start + visit.minutes;
      return (
        end <= PACES[prefs.pace].end &&
        openFor(visit, date, start) !== false &&
        !busy.some((b) => overlaps(b, start, end))
      );
    }) ?? null
  );
}

/**
 * Places a day's visits in order, each as early as it fits after the one before. A visit that
 * fits nowhere is returned in `failed` and leaves the rest of the day untouched.
 */
export function scheduleDay(
  date: string,
  visits: Visit[],
  blocks: Block[],
  prefs: TripPrefs,
): { placed: Placed[]; failed: Visit[] } {
  const pace = PACES[prefs.pace];
  const placed: Placed[] = [];
  const failed: Visit[] = [];
  let cursor = pace.start;
  let from: [number, number] | null = null;

  for (const visit of visits) {
    const travelMinutes =
      from && visit.location ? travel(distanceKm(from, visit.location), prefs).minutes : 0;
    const start = firstStart(visit, date, cursor + travelMinutes, blocks, prefs);
    if (start === null) {
      failed.push(visit);
      continue;
    }
    const unknownHours = visit.kind === "sight" && visit.hours === null;
    placed.push({ visit, start, warnings: unknownHours ? ["hours_unknown"] : [] });
    cursor = start + visit.minutes;
    if (visit.location) from = visit.location;
  }
  return { placed, failed };
}

/** Whether the visit's hours let it fit into an empty day on this date */
export function hoursAllow(visit: Visit, date: string, prefs: TripPrefs) {
  const pace = PACES[prefs.pace];
  const opens = openingTime(visit, date);
  const starts = opens !== null && opens > pace.start ? [pace.start, opens] : [pace.start];
  return starts.some(
    (start) => start + visit.minutes <= pace.end && openFor(visit, date, start) !== false,
  );
}

/** "YYYY-MM-DD" plus a number of days, worked out in UTC so the server's time zone can't shift it */
export function addDays(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}
