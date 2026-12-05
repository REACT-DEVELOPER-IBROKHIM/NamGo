"use client";

import type { CityEvent, TripTemplate } from "@namgo/shared";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { visibleTemplates } from "@/lib/trip/dates";
import { defaultPrefs } from "@/lib/trip/state";
import { useTripStore } from "@/lib/trip/store";
import { PickList } from "./PickList";
import { PlanView } from "./PlanView";
import { TemplateCard } from "./TemplateCard";
import { useArrange } from "./useArrange";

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

export function TripScreen({ templates, events, names, today, usdRate }: Props) {
  const t = useT();
  const hydrated = useTripStore((s) => s.hydrated);
  const picks = useTripStore((s) => s.picks);
  const prefs = useTripStore((s) => s.prefs);
  const trip = useTripStore((s) => s.trip);
  const { pending, run, error } = useArrange();

  if (!hydrated) return <Skeleton />;

  function chooseTemplate(template: TripTemplate) {
    const hotel = picks.filter((p) => p.kind === "hotel");
    run({
      request: {
        prefs: { ...(prefs ?? defaultPrefs(today)), ...template.prefs },
        picks: [...template.picks.filter((p) => p.kind !== "hotel"), ...hotel],
      },
    });
  }

  if (trip) {
    return (
      <section className="px-5 pt-5">
        <h1 className="font-display text-heading-1">{t.trip.planTitle(trip.days.length)}</h1>
        {prefs && (
          <div className="mt-4">
            <PlanView trip={trip} prefs={prefs} names={names} usdRate={usdRate} />
          </div>
        )}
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
            onClick={() => run({ request: { prefs, picks } })}
            className={`${buttonClass} bg-coral text-ink`}
          >
            {pending ? t.trip.arranging : t.trip.arrange}
          </button>
        ) : (
          <Link href="/trip/setup/when" className={`${buttonClass} bg-coral text-ink`}>
            {t.trip.arrange}
          </Link>
        )}
      </div>
    </section>
  );
}
