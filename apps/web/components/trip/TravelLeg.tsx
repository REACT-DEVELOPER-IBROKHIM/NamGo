"use client";

import type { TripStop } from "@namgo/shared";
import { useT } from "@/lib/i18n/client";

/** "🚶 8 min walk" or "🚕 12 min by taxi" between two stops */
export function TravelLeg({ travel }: { travel: NonNullable<TripStop["travelNext"]> }) {
  const t = useT();
  return (
    <p className="mt-3 ml-16 text-plan-body text-ink-body">
      <span aria-hidden="true">{travel.mode === "walk" ? "🚶 " : "🚕 "}</span>
      {travel.mode === "walk" ? t.trip.plan.walk(travel.minutes) : t.trip.plan.taxi(travel.minutes)}
    </p>
  );
}
