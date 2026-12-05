import type { ProgramItem } from "@namgo/shared";

const DAY_MS = 86_400_000;

/** Every date from start to end, both included (YYYY-MM-DD) */
export function festivalDays(start: string, end: string): string[] {
  const first = Date.parse(start);
  const count = (Date.parse(end) - first) / DAY_MS + 1;
  return Array.from({ length: Math.max(count, 0) }, (_, i) =>
    new Date(first + i * DAY_MS).toISOString().slice(0, 10),
  );
}

/** The day to open on: the one in the link, else today, else the first day */
export function pickDay(days: string[], requested: string | undefined, today: string): string {
  if (requested && days.includes(requested)) return requested;
  return days.includes(today) ? today : (days[0] ?? today);
}

export type Block<T> =
  | { kind: "hero"; items: [T] }
  | { kind: "trio"; items: [T, T, T]; mirrored: boolean }
  | { kind: "duo"; items: [T, T] }
  | { kind: "wide"; items: [T] };

/**
 * Groups one day's sessions into blocks of different sizes, in time order. Highlights get a hero;
 * the rest alternate between trios (one tall card, two short) and duos, so the page never repeats one shape.
 */
export function layoutProgram<T extends Pick<ProgramItem, "isHighlight">>(items: T[]): Block<T>[] {
  const blocks: Block<T>[] = [];
  let trios = 0;
  let run: T[] = [];

  const flush = () => {
    while (run.length > 0) {
      const left = run.length;
      // Alternate trio and duo, but let 2 and 3 close a run exactly so no card is left alone
      const takeTrio = left === 3 || (left > 3 && blocks.length % 2 === 0);
      if (left === 1) {
        blocks.push({ kind: "wide", items: [run[0]] });
        run = [];
      } else if (takeTrio) {
        const [a, b, c, ...rest] = run;
        blocks.push({ kind: "trio", items: [a, b, c], mirrored: trios++ % 2 === 1 });
        run = rest;
      } else {
        const [a, b, ...rest] = run;
        blocks.push({ kind: "duo", items: [a, b] });
        run = rest;
      }
    }
  };

  for (const item of items) {
    if (item.isHighlight) {
      flush();
      blocks.push({ kind: "hero", items: [item] });
    } else {
      run.push(item);
    }
  }
  flush();
  return blocks;
}

export type SessionStatus = "upcoming" | "now" | "past";

/**
 * Where a session stands today in Namangan. Only today's sessions can be on now or past:
 * a day the visitor browses to on purpose shouldn't look faded. Times compare as HH:MM strings
 */
export function sessionStatus(
  session: Pick<ProgramItem, "date" | "startTime" | "endTime">,
  now: { date: string; time: string },
): SessionStatus {
  if (session.date !== now.date || now.time < session.startTime) return "upcoming";
  return now.time < session.endTime ? "now" : "past";
}
