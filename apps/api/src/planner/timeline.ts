import type { OpeningHours, TripPick, TripPrefs, TripWarning } from "@namgo/shared";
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
  /** Only sights have opening hours; null means unknown */
  hours: OpeningHours | null;
  /** The trip dates the visit can go on */
  runsOn: (date: string) => boolean;
};

/** A part of the day that visits schedule around. Times are minutes since midnight */
export type Block = { name: BlockName | "event"; start: number; end: number };

export type Placed = { visit: Visit; start: number; warnings: TripWarning[] };

const overlaps = (a: { start: number; end: number }, start: number, end: number) =>
  start < a.end && a.start < end;

/**
 * The fixed blocks of one day, in time order. A lunch or dinner that clashes with a fixed event
 * starts when the event ends; breakfast or rest that clashes with one is dropped that day.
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
  const meals = [afterEvents(block("lunch")), afterEvents(block("dinner"))];
  const optional: Block[] = [];
  if (hasHotel) optional.push(block("breakfast"));
  if (prefs.pace === "relaxed" || prefs.withElders) optional.push(block("rest"));
  const kept = optional.filter(
    (b) => !clashes(b) && !meals.some((meal) => overlaps(meal, b.start, b.end)),
  );

  return [...kept, ...meals, ...events].sort((a, b) => a.start - b.start);
}

/** Whether the visit is open for its whole length; null when its hours are unknown */
function openFor(visit: Visit, date: string, start: number) {
  if (visit.kind === "event") return true;
  return isOpenDuring(visit.hours, date, start, visit.minutes);
}

function openingTime(visit: Visit, date: string) {
  const today = visit.hours?.[weekdayOf(date)];
  return today ? toMinutes(today.open) : null;
}

/** The first start at or after `earliest` that is open, clear of every block and done in time */
function firstStart(
  visit: Visit,
  date: string,
  earliest: number,
  blocks: Block[],
  dayEnd: number,
): number | null {
  const opens = openingTime(visit, date);
  const candidates = [
    earliest,
    ...(opens !== null && opens > earliest ? [opens] : []),
    ...blocks.map((b) => b.end).filter((end) => end > earliest),
  ].sort((a, b) => a - b);

  return (
    candidates.find((start) => {
      const end = start + visit.minutes;
      return (
        end <= dayEnd &&
        openFor(visit, date, start) !== false &&
        !blocks.some((b) => overlaps(b, start, end))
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
    const start = firstStart(visit, date, cursor + travelMinutes, blocks, pace.end);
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
