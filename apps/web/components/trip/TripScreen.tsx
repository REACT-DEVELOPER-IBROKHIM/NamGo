"use client";

import type { ArrangeRequest, CityEvent, TripPick, TripPrefs, TripTemplate } from "@namgo/shared";
import type { Route } from "next";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { arrangeTripAction } from "@/lib/trip/actions";
import { visibleTemplates } from "@/lib/trip/dates";
import { applyArrange, defaultPrefs } from "@/lib/trip/state";
import { useTripStore } from "@/lib/trip/store";
import { PickList } from "./PickList";
import { TemplateCard } from "./TemplateCard";

type Props = {
  templates: TripTemplate[];
  events: CityEvent[];
  names: Record<string, string>;
  today: string;
  /** Som per US dollar, for the plan's costs; null when the rate feed is down */
  usdRate: number | null;
};

function Skeleton() {
  const t = useT();
  return (
    <div role="status" aria-label={t.common.loading} className="animate-pulse px-5 pt-5">
      <div className="h-8 w-56 rounded-16 bg-line" />
      <div className="mt-6 h-28 rounded-24 bg-line" />
      <div className="mt-3 h-28 rounded-24 bg-line" />
      <div className="mt-3 h-28 rounded-24 bg-line" />
    </div>
  );
}

const buttonClass =
  "flex min-h-14 w-full cursor-pointer items-center justify-center rounded-pill px-6 text-plan-title disabled:opacity-60";

export function TripScreen({ templates, events, names, today }: Props) {
  const t = useT();
  const hydrated = useTripStore((s) => s.hydrated);
  const picks = useTripStore((s) => s.picks);
  const prefs = useTripStore((s) => s.prefs);
  const trip = useTripStore((s) => s.trip);
  const commit = useTripStore((s) => s.commit);
  const [pending, startTransition] = useTransition();
  // The request that failed, so Retry sends the same one
  const [failed, setFailed] = useState<{ prefs: TripPrefs; picks: TripPick[] } | null>(null);

  if (!hydrated) return <Skeleton />;

  function arrange(request: ArrangeRequest) {
    setFailed(null);
    startTransition(async () => {
      const result = await arrangeTripAction(request);
      if (!result.ok) {
        setFailed(request);
        return;
      }
      const s = useTripStore.getState();
      const current = {
        picks: s.picks,
        prefs: request.prefs,
        layout: s.layout,
        trip: s.trip,
        tripLocale: s.tripLocale,
        stale: s.stale,
      };
      commit(applyArrange(current, result, request.picks));
    });
  }

  function chooseTemplate(template: TripTemplate) {
    const hotel = picks.filter((p) => p.kind === "hotel");
    arrange({
      prefs: { ...(prefs ?? defaultPrefs(today)), ...template.prefs },
      picks: [...template.picks.filter((p) => p.kind !== "hotel"), ...hotel],
    });
  }

  const error = failed && (
    <div role="alert" className="mt-4 rounded-24 bg-coral-soft p-4">
      <p className="text-plan-body">{t.trip.arrangeFailed}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() => arrange(failed)}
        className="mt-3 flex min-h-12 cursor-pointer items-center rounded-pill bg-ink px-6 text-plan-body text-on-dark disabled:opacity-60"
      >
        {t.trip.retry}
      </button>
    </div>
  );

  if (trip) {
    return (
      <section className="px-5 pt-5">
        <h1 className="font-display text-heading-1">{t.trip.planTitle(trip.layout.length)}</h1>
        {/* TODO(Task 8): the plan view goes here */}
      </section>
    );
  }

  if (picks.length === 0) {
    const shown = visibleTemplates(templates, events, prefs?.startDate ?? today, prefs?.days ?? 2);
    return (
      <section className="px-5 pt-5">
        <h1 className="font-display text-heading-1">{t.trip.empty.title}</h1>
        <ul className="mt-5 flex flex-col gap-3">
          {shown.map((template) => (
            <li key={template.slug}>
              <TemplateCard template={template} disabled={pending} onChoose={chooseTemplate} />
            </li>
          ))}
        </ul>
        {error}
        {/* The pick screen (/trip/pick) comes in a later release, so this hint stands in for its link */}
        <p className="mt-5 text-plan-body text-ink-body">{t.trip.empty.addHint}</p>
        <button
          type="button"
          disabled
          className={`${buttonClass} mt-5 flex-col bg-sand text-ink-muted`}
        >
          {t.trip.empty.ai}
          <span className="text-plan-body">{t.trip.empty.aiSoon}</span>
        </button>
      </section>
    );
  }

  return (
    <section className="px-5 pt-5">
      <h1 className="font-display text-heading-1">{t.trip.picks.title}</h1>
      <div className="mt-5">
        <PickList picks={picks} names={names} />
      </div>
      {error}
      <div className="mt-5">
        {prefs ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => arrange({ prefs, picks })}
            className={`${buttonClass} bg-coral text-ink`}
          >
            {pending ? t.trip.arranging : t.trip.arrange}
          </button>
        ) : (
          <Link // The setup steps come with the next change; until then the route is not typed
            href={"/trip/setup/when" as Route}
            className={`${buttonClass} bg-coral text-ink`}
          >
            {t.trip.arrange}
          </Link>
        )}
      </div>
    </section>
  );
}
