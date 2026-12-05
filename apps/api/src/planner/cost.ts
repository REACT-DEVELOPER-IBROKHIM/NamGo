import type { Hotel, Trip, TripDay, TripPrefs, TripStop } from "@namgo/shared";

type Range = { min: number | null; max: number | null };

/** A price range times a count; null when the top price is unknown. A missing bottom means the top */
export function times(price: Range | null, count: number): TripStop["cost"] {
  if (!price || price.max === null) return null;
  return { min: (price.min ?? price.max) * count, max: price.max * count };
}

/** Whether a stop has a fee of its own. Events, rest and breakfast at the hotel don't */
const charges = (stop: TripStop) =>
  stop.kind === "sight" || (stop.kind === "meal" && stop.at === "restaurant");

/**
 * The whole trip for the whole party: stop costs plus the hotel, one room per two people for
 * every night (days − 1). Fees are unknown when a sight, a meal or the hotel has no price.
 */
export function tripCost(days: TripDay[], hotel: Hotel | null, prefs: TripPrefs): Trip["cost"] {
  const parts = days.flatMap((day) => day.stops.filter(charges).map((stop) => stop.cost));
  const nights = prefs.days - 1;
  if (hotel && nights > 0) parts.push(times(hotel.price, nights * Math.ceil(prefs.people / 2)));

  const known = parts.filter((cost) => cost !== null);
  return {
    currency: "UZS",
    min: known.reduce((sum, cost) => sum + cost.min, 0),
    max: known.reduce((sum, cost) => sum + cost.max, 0),
    unknownFees: known.length < parts.length,
  };
}
