import type { OpeningHours, Restaurant, Weekday } from "@namgo/shared";

// Indexed by Date.getUTCDay()
const WEEKDAYS: Weekday[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

// Opening hours are Namangan time. Uzbekistan is UTC+5 all year, with no daylight saving
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;

/**
 * Today's hours in Namangan: "09:00–03:00", "always" when open around the clock,
 * "closed" on a day off, or null when the hours are unknown
 */
export function hoursToday(hours: OpeningHours | null, now = new Date()) {
  if (!hours) return null;
  const today = hours[WEEKDAYS[new Date(now.getTime() + TASHKENT_OFFSET_MS).getUTCDay()]];
  if (!today) return "closed";
  if (today.open === "00:00" && today.close === "24:00") return "always";
  return `${today.open}–${today.close === "24:00" ? "00:00" : today.close}`;
}

const compact = (amount: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact" }).format(amount);

/** A short spend per person for pins, e.g. "200K–250K UZS" or "< 50K UZS". null when unpriced */
export function formatSpend({ min, max }: Restaurant["price"]) {
  if (max === null) return null;
  if (min === null) return `< ${compact(max)} UZS`;
  return min === max ? `${compact(max)} UZS` : `${compact(min)}–${compact(max)} UZS`;
}
