"use client";

import type { TripStop } from "@namgo/shared";
import { PhoneIcon, RouteIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { directionsUrl } from "@/lib/sights";
import { priceRange } from "@/lib/trip/plan";

const icon = (stop: TripStop) =>
  stop.kind === "sight"
    ? "🏛"
    : stop.kind === "event"
      ? "🎉"
      : stop.kind === "rest"
        ? "☕"
        : stop.meal === "breakfast"
          ? "☀"
          : "🍽";

const pill =
  "flex min-h-12 items-center justify-center gap-2 rounded-pill px-5 text-plan-body text-ink";

/** One stop of the day: time, what it is, why it's there, what it costs */
export function StopRow({ stop }: { stop: TripStop }) {
  const t = useT();
  const p = t.trip.plan;
  return (
    <div className="flex gap-3">
      <time className="w-13 flex-none pt-1 text-time">{stop.start}</time>
      <div className="min-w-0 flex-1 rounded-24 bg-card p-4">
        <h3 className="text-plan-title">
          <span aria-hidden="true">{icon(stop)} </span>
          {stop.title}
        </h3>
        <p className="mt-1 text-plan-body text-ink-body">{stop.reason}</p>
        {stop.cost && (
          <p className="mt-1 text-plan-body">
            {stop.cost.max === 0 ? p.free : priceRange(stop.cost.min, stop.cost.max)}
          </p>
        )}
        {stop.warnings.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {stop.warnings.map((w) => (
              <li key={w} className="rounded-pill bg-sun-soft px-3 py-1 text-plan-body">
                {w === "late" ? p.warnings.late(stop.start) : p.warnings[w]}
              </li>
            ))}
          </ul>
        )}
        {(stop.location || stop.phone) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {stop.location && (
              <a
                href={directionsUrl(stop.location)}
                target="_blank"
                rel="noreferrer"
                aria-label={p.directionsTo(stop.title)}
                className={`${pill} bg-coral`}
              >
                <RouteIcon />
                {t.hotel.directions}
              </a>
            )}
            {stop.phone && (
              <a
                href={`tel:${stop.phone.replaceAll(" ", "")}`}
                aria-label={p.callTo(stop.title)}
                className={`${pill} bg-sand`}
              >
                <PhoneIcon />
                {t.hotel.call}
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
