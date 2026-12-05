import type { OpeningHours, Sight } from "@namgo/shared";

/** The only file that knows how a sight from the sights API is shaped */

/** Entry fees that mean free, trimmed and lower-cased: English, Uzbek, Russian */
const FREE = new Set(["free", "bepul", "бесплатно", "tekin"]);

/**
 * The sight's hours in a form the planner can check. The sights API only has free text such as
 * "Mon–Fri 09:00–18:00", so this is always null (unknown) for now. Structured hours are a planned
 * addition to the sights API; read them here when they arrive.
 */
// When this returns real hours, turn the test.todo in test/arrange.test.ts ("a sight closed on
// Monday moves to Tuesday") into a test: arrange's `closed` reason is only reachable then.
export function sightHours(_sight: Sight): OpeningHours | null {
  return null;
}

/** Per person: nothing when the entry fee says free, otherwise unknown */
export function sightPrice(sight: Sight): { min: number; max: number } | null {
  const fee = sight.entry_fee?.trim().toLowerCase();
  return fee !== undefined && FREE.has(fee) ? { min: 0, max: 0 } : null;
}
