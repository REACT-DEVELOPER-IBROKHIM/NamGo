import type { DayHours, OpeningHours, Weekday } from "@namgo/shared";

// Indexed by Date.getUTCDay()
const WEEKDAYS: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

// Opening hours are Asia/Tashkent wall-clock time. Uzbekistan is UTC+5 all year with no
// daylight saving, so a fixed offset gives the same answer as a time-zone lookup.
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

/** "HH:MM" as minutes since midnight. "24:00" becomes 1440, the end of the day */
function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** A close at or before the open means the place closes after midnight */
const runsPastMidnight = (day: DayHours) => toMinutes(day.close) <= toMinutes(day.open);

/** Whether a place is open at a moment: null when its hours are unknown */
export function isOpenAt(hours: OpeningHours | null, at: Date): boolean | null {
  if (!hours) return null;

  const local = new Date(at.getTime() + TASHKENT_OFFSET_MS);
  const weekday = local.getUTCDay();
  const now = local.getUTCHours() * 60 + local.getUTCMinutes();
  const today = hours[WEEKDAYS[weekday]];
  const yesterday = hours[WEEKDAYS[(weekday + 6) % 7]];

  if (today) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (runsPastMidnight(today) ? now >= open : open <= now && now < close) return true;
  }
  // Late hours from the day before carry on into the early morning
  if (yesterday && runsPastMidnight(yesterday) && now < toMinutes(yesterday.close)) return true;

  return false;
}
