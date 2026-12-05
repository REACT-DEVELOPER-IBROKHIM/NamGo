"use client";

import type { Trip, TripPrefs } from "@namgo/shared";
import Link from "next/link";
import { useId, useState } from "react";
import { formatDay } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/client";
import { pickKey } from "@/lib/trip/names";
import { useTripStore } from "@/lib/trip/store";
import { CostCard } from "./CostCard";
import { DayTabs } from "./DayTabs";
import { StopRow } from "./StopRow";
import { TravelLeg } from "./TravelLeg";

type Props = {
  trip: Trip;
  prefs: TripPrefs;
  names: Record<string, string>;
  /** Som per US dollar; null when the rate feed is down */
  usdRate: number | null;
  /** Hides every control that changes the trip, for a shared itinerary */
  readOnly?: boolean;
};

/** The arranged trip as a day-by-day timeline */
export function PlanView({ trip, prefs, names, usdRate, readOnly = false }: Props) {
  const t = useT();
  const locale = useLocale();
  const p = t.trip.plan;
  const id = useId();
  const clear = useTripStore((s) => s.clear);
  const [selected, setSelected] = useState(0);
  const day = Math.min(selected, trip.days.length - 1);

  return (
    <div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-plan-body text-ink-body">
        <span>
          {p.summary(t.trip.setup.when.days(trip.days.length), formatDay(prefs.startDate, locale))}
          {" · "}
          {t.trip.setup.who.people(prefs.people)}
          {" · "}
          {p.budget[prefs.budget]}
        </span>
        {!readOnly && (
          <Link
            href="/trip/setup/when"
            aria-label={p.changeLabel}
            className="flex min-h-12 items-center rounded-pill bg-card px-5 text-plan-body text-ink print:hidden"
          >
            {p.change}
          </Link>
        )}
      </p>

      <div className="mt-4">
        <DayTabs days={trip.days} selected={day} onSelect={setSelected} idPrefix={id} />
      </div>

      {trip.days.map((d, i) => (
        <div
          key={d.date}
          id={`${id}-day-${i}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${i}`}
          className={i === day ? "mt-4" : "hidden print:block"}
        >
          {d.stops.length === 0 ? (
            <p className="text-plan-body text-ink-body">{p.emptyDay}</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {d.stops.map((stop, j) => (
                // Stops can repeat (two rests), so the place in the day is part of the key
                <li key={`${j}-${stop.kind}-${stop.slug}`}>
                  <StopRow stop={stop} />
                  {stop.travelNext && <TravelLeg travel={stop.travelNext} />}
                </li>
              ))}
            </ol>
          )}
        </div>
      ))}

      <CostCard trip={trip} people={prefs.people} usdRate={usdRate} />

      {trip.unplaced.length > 0 && (
        <section aria-labelledby={`${id}-unplaced`} className="mt-6">
          <h2 id={`${id}-unplaced`} className="text-plan-title">
            {p.unplaced.title}
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {trip.unplaced.map(({ pick, reason }) => (
              <li key={pickKey(pick)} className="rounded-22 bg-card p-4 text-plan-body">
                <span className="font-bold">{names[pickKey(pick)] ?? pick.slug}</span>
                <span className="block text-ink-body">{p.unplaced[reason]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!readOnly && (
        <div className="mt-6 mb-8 print:hidden">
          <button
            type="button"
            onClick={clear}
            className="flex min-h-14 w-full cursor-pointer items-center justify-center rounded-pill bg-card px-6 text-plan-title"
          >
            {p.startOver}
          </button>
        </div>
      )}
    </div>
  );
}
