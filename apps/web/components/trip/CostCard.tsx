"use client";

import type { Trip } from "@namgo/shared";
import { useT } from "@/lib/i18n/client";
import { somRange, usdRange } from "@/lib/trip/plan";

/** The whole trip's cost for the party, in so'm and, when the rate is known, dollars */
export function CostCard({
  trip,
  people,
  usdRate,
}: {
  trip: Trip;
  people: number;
  usdRate: number | null;
}) {
  const t = useT();
  const c = t.trip.plan.cost;
  const { min, max, unknownFees } = trip.cost;
  return (
    <section aria-labelledby="trip-cost" className="mt-6 rounded-24 bg-sun-soft p-5">
      <h2 id="trip-cost" className="text-plan-title">
        {c.title}
      </h2>
      <p className="mt-1 text-plan-body">
        {max === 0 ? c.free : c.about(somRange(min, max), people)}
        {max > 0 && usdRate !== null && ` ${c.usd(usdRange(min, max, usdRate))}`}
      </p>
      {unknownFees && <p className="text-plan-body text-ink-body">{c.unknownFees}</p>}
      {trip.hotel && (
        <p className="text-plan-body text-ink-body">
          {c.hotel(trip.hotel.name, trip.days.length - 1)}
        </p>
      )}
    </section>
  );
}
