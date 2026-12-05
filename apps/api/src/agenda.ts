import type { AgendaDay, AgendaItem } from "@namgo/shared";

/** Items already in date and time order, one entry per day */
export function byDay(items: AgendaItem[]): AgendaDay[] {
  const days = new Map<string, AgendaItem[]>();
  for (const item of items) {
    const day = days.get(item.date);
    if (day) day.push(item);
    else days.set(item.date, [item]);
  }
  return [...days].map(([date, dayItems]) => ({ date, items: dayItems }));
}
