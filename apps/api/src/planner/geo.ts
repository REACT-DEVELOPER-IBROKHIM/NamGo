import type { TripPrefs } from "@namgo/shared";

const EARTH_RADIUS_KM = 6371;
const WALK_KMH = 4;
const TAXI_KMH = 25;
/** Waiting for and getting into a taxi */
const TAXI_EXTRA_MINUTES = 5;

/** Straight-line (haversine) distance between two [lng, lat] points */
export function distanceKm(a: [number, number], b: [number, number]) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** How far a visitor walks before taking a taxi: less with older people or at a relaxed pace */
function walkLimitKm(prefs: TripPrefs) {
  return prefs.withElders || prefs.pace === "relaxed" ? 0.6 : 1.2;
}

export function travel(km: number, prefs: TripPrefs): { minutes: number; mode: "walk" | "taxi" } {
  if (km <= walkLimitKm(prefs)) return { mode: "walk", minutes: Math.ceil((km / WALK_KMH) * 60) };
  return { mode: "taxi", minutes: Math.round((km / TAXI_KMH) * 60) + TAXI_EXTRA_MINUTES };
}
