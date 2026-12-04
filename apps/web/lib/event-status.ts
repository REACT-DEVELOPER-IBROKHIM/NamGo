import type { CityEvent } from "@namgo/shared";

export type EventStatus =
  | { kind: "upcoming"; daysUntil: number }
  | { kind: "live"; day: number; totalDays: number }
  | { kind: "ended" };

const DAY_MS = 86_400_000;

// Date-only ISO strings parse as UTC midnight, so the difference is always whole days
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY_MS;

/** Where an event stands on a given day. Both event dates are inclusive. */
export function eventStatus(
  event: Pick<CityEvent, "startDate" | "endDate">,
  today: string,
): EventStatus {
  if (today < event.startDate) {
    return { kind: "upcoming", daysUntil: daysBetween(today, event.startDate) };
  }
  if (today > event.endDate) return { kind: "ended" };
  return {
    kind: "live",
    day: daysBetween(event.startDate, today) + 1,
    totalDays: daysBetween(event.startDate, event.endDate) + 1,
  };
}
