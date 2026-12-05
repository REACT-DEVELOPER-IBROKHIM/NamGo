"use client";

import type { ArrangeRequest, TripBudget, TripPace, TripPrefs } from "@namgo/shared";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { arrangeTripAction } from "@/lib/trip/actions";
import { addDays } from "@/lib/trip/dates";
import { applyArrange, defaultPrefs, hasPick } from "@/lib/trip/state";
import { useTripStore } from "@/lib/trip/store";
import { STEPS, type Step } from "./steps";

type Props = {
  step: Step;
  today: string;
  /** "event:<slug>" when the visitor came from an event's Plan my visit */
  pick?: string;
  /** Shown until the phone's saved trip is read */
  skeleton: ReactNode;
};

const EVENT_PICK = /^event:([\w-]{1,100})$/;

const buttonClass =
  "flex min-h-14 w-full cursor-pointer items-center justify-center rounded-pill px-6 text-plan-title disabled:opacity-60";

// The step's own choices, put back to the defaults by "I'm not sure, choose for me"
const STEP_FIELDS: Record<Step, (keyof TripPrefs)[]> = {
  when: ["startDate", "days"],
  who: ["people", "withKids", "withElders"],
  pace: ["pace"],
  budget: ["budget"],
  food: ["vegetarian"],
};

/** One big radio card: a native radio inside a label, so the keyboard and screen readers work as they are */
function Card({
  name,
  checked,
  onChange,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-24 border-2 border-line bg-card px-5 py-3 text-plan-body has-checked:border-ink has-checked:bg-sun-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  decrease,
  increase,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  decrease: string;
  increase: string;
}) {
  const round =
    "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-ink text-plan-title text-on-dark disabled:cursor-default disabled:opacity-40";
  return (
    <fieldset className="flex min-h-16 w-full min-w-0 items-center justify-between gap-3 rounded-24 bg-card px-4 py-2">
      <legend className="sr-only">{label}</legend>
      <button
        type="button"
        aria-label={decrease}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className={round}
      >
        −
      </button>
      <output className="text-center text-plan-title">{label}</output>
      <button
        type="button"
        aria-label={increase}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={round}
      >
        +
      </button>
    </fieldset>
  );
}

function Toggle({
  pressed,
  onToggle,
  children,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-24 border-2 border-line bg-card px-5 py-3 text-left text-plan-body aria-pressed:border-ink aria-pressed:bg-sun-soft"
    >
      {children}
      <span aria-hidden="true" className="text-plan-title">
        {pressed ? "✓" : ""}
      </span>
    </button>
  );
}

const PACE_ICONS: Record<TripPace, string> = { relaxed: "☕", normal: "🚶", busy: "⚡" };
const BUDGETS: TripBudget[] = ["economy", "mid", "premium"];
const PACES: TripPace[] = ["relaxed", "normal", "busy"];

export function StepScreen({ step, today, pick, skeleton }: Props) {
  const t = useT();
  const router = useRouter();
  const hydrated = useTripStore((s) => s.hydrated);
  const stored = useTripStore((s) => s.prefs);
  const setPrefs = useTripStore((s) => s.setPrefs);
  const commit = useTripStore((s) => s.commit);
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState<ArrangeRequest | null>(null);

  // Arriving from an event: add it once the saved trip is read, unless it is already there
  useEffect(() => {
    if (!hydrated) return;
    const match = pick ? EVENT_PICK.exec(pick) : null;
    if (!match) return;
    const eventPick = { kind: "event", slug: match[1] } as const;
    const { picks, toggle } = useTripStore.getState();
    if (!hasPick(picks, eventPick)) toggle(eventPick);
    // Drop the query, so a reload doesn't add an event the visitor has since removed
    router.replace(`/trip/setup/${step}` as Route);
  }, [hydrated, pick, router, step]);

  // Each step is a new mount: put focus on its heading so "Step N of 5" and the question are read
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (hydrated) heading.current?.focus();
  }, [hydrated]);

  if (!hydrated) return skeleton;

  const index = STEPS.indexOf(step);
  const last = index === STEPS.length - 1;
  const base = defaultPrefs(today);
  // A saved start date from an earlier day would be refused by the API
  const draft: TripPrefs = {
    ...(stored ?? base),
    startDate: stored && stored.startDate >= today ? stored.startDate : today,
  };
  const back = (index === 0 ? "/trip" : `/trip/setup/${STEPS[index - 1]}`) as Route;
  const nextHref = last ? null : (`/trip/setup/${STEPS[index + 1]}` as Route);

  const change = (patch: Partial<TripPrefs>) => setPrefs({ ...draft, ...patch });

  function arrange(prefs: TripPrefs) {
    setFailed(null);
    setPrefs(prefs);
    const { picks, layout } = useTripStore.getState();
    const request: ArrangeRequest = layout ? { prefs, picks, layout } : { prefs, picks };
    send(request);
  }

  function send(request: ArrangeRequest) {
    setFailed(null);
    startTransition(async () => {
      const result = await arrangeTripAction(request);
      if (!result.ok) {
        setFailed(request);
        return;
      }
      const s = useTripStore.getState();
      commit(
        applyArrange(
          {
            picks: s.picks,
            prefs: request.prefs,
            layout: s.layout,
            trip: s.trip,
            tripLocale: s.tripLocale,
            stale: s.stale,
          },
          result,
          request.picks,
        ),
      );
      router.push("/trip");
    });
  }

  function unsure() {
    const reset: Partial<TripPrefs> = {};
    for (const field of STEP_FIELDS[step]) Object.assign(reset, { [field]: base[field] });
    const prefs = { ...draft, ...reset };
    if (last) {
      arrange(prefs);
      return;
    }
    setPrefs(prefs);
    router.push(nextHref as Route);
  }

  const s = t.trip.setup;
  const startOptions = [
    { n: 0, label: s.when.today },
    { n: 1, label: s.when.tomorrow },
    { n: 2, label: s.when.inTwoDays },
  ];
  const title = {
    when: s.when.title,
    who: s.who.title,
    pace: s.pace.title,
    budget: s.budget.title,
    food: s.food.title,
  }[step];

  const secondary =
    "flex min-h-14 w-full cursor-pointer items-center justify-center rounded-pill bg-card px-6 text-center text-plan-body disabled:opacity-60";

  return (
    <section className="px-5 pt-5">
      <header className="flex items-center gap-4">
        <Link
          href={back}
          aria-disabled={pending}
          onClick={(e) => {
            // A late answer must not push to /trip after the visitor has left
            if (pending) e.preventDefault();
          }}
          className="flex min-h-12 shrink-0 items-center rounded-pill bg-card px-5 text-plan-body text-ink aria-disabled:opacity-60"
        >
          {t.nav.back}
        </Link>
        <p id="setup-step" className="text-plan-body text-ink-body">
          {s.stepOf(index + 1, STEPS.length)}
        </p>
      </header>

      <h1
        ref={heading}
        tabIndex={-1}
        aria-describedby="setup-step"
        className="mt-5 font-display text-heading-1 outline-none focus-visible:underline focus-visible:decoration-coral focus-visible:decoration-4 focus-visible:underline-offset-8"
      >
        {title}
      </h1>

      <div className="mt-5 flex flex-col gap-3">
        {step === "when" && (
          <>
            <div role="radiogroup" aria-label={s.when.title} className="flex flex-col gap-3">
              {startOptions.map(({ n, label }) => (
                <Card
                  key={n}
                  name="start"
                  checked={draft.startDate === addDays(today, n)}
                  onChange={() => change({ startDate: addDays(today, n) })}
                >
                  {label}
                </Card>
              ))}
            </div>
            <h2 className="mt-3 text-plan-title">{s.when.daysTitle}</h2>
            <div role="radiogroup" aria-label={s.when.daysTitle} className="flex flex-col gap-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <Card
                  key={n}
                  name="days"
                  checked={draft.days === n}
                  onChange={() => change({ days: n })}
                >
                  {s.when.days(n)}
                </Card>
              ))}
              <Card name="days" checked={draft.days > 5} onChange={() => change({ days: 6 })}>
                {s.when.more}
              </Card>
            </div>
            {draft.days > 5 && (
              <Stepper
                label={s.when.days(draft.days)}
                value={draft.days}
                min={6}
                max={7}
                onChange={(days) => change({ days })}
                decrease={s.when.fewer}
                increase={s.when.extra}
              />
            )}
          </>
        )}

        {step === "who" && (
          <>
            <Stepper
              label={s.who.people(draft.people)}
              value={draft.people}
              min={1}
              max={10}
              onChange={(people) => change({ people })}
              decrease={s.who.fewer}
              increase={s.who.more}
            />
            <Toggle pressed={draft.withKids} onToggle={() => change({ withKids: !draft.withKids })}>
              {s.who.kids}
            </Toggle>
            <Toggle
              pressed={draft.withElders}
              onToggle={() => change({ withElders: !draft.withElders })}
            >
              {s.who.elders}
            </Toggle>
          </>
        )}

        {step === "pace" && (
          <div role="radiogroup" aria-label={s.pace.title} className="flex flex-col gap-3">
            {PACES.map((pace) => (
              <Card
                key={pace}
                name="pace"
                checked={draft.pace === pace}
                onChange={() => change({ pace })}
              >
                <span aria-hidden="true" className="text-plan-title">
                  {PACE_ICONS[pace]}
                </span>
                <span>
                  <span className="block font-bold">{s.pace[pace].name}</span>
                  <span className="block text-ink-body">{s.pace[pace].body}</span>
                </span>
              </Card>
            ))}
          </div>
        )}

        {step === "budget" && (
          <div role="radiogroup" aria-label={s.budget.title} className="flex flex-col gap-3">
            {BUDGETS.map((budget) => (
              <Card
                key={budget}
                name="budget"
                checked={draft.budget === budget}
                onChange={() => change({ budget })}
              >
                <span>
                  <span className="block font-bold">{s.budget[budget].name}</span>
                  <span className="block text-ink-body">{s.budget[budget].body}</span>
                </span>
              </Card>
            ))}
          </div>
        )}

        {step === "food" && (
          <div role="radiogroup" aria-label={s.food.title} className="flex flex-col gap-3">
            <Card
              name="food"
              checked={!draft.vegetarian}
              onChange={() => change({ vegetarian: false })}
            >
              {s.food.all}
            </Card>
            <Card
              name="food"
              checked={draft.vegetarian}
              onChange={() => change({ vegetarian: true })}
            >
              {s.food.vegetarian}
            </Card>
          </div>
        )}
      </div>

      {failed && (
        <div role="alert" className="mt-5 rounded-24 bg-coral-soft p-4">
          <p className="text-plan-body">{t.trip.arrangeFailed}</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => send(failed)}
            className="mt-3 flex min-h-12 cursor-pointer items-center rounded-pill bg-ink px-6 text-plan-body text-on-dark disabled:opacity-60"
          >
            {t.trip.retry}
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3">
        {nextHref ? (
          <Link href={nextHref} className={`${buttonClass} bg-coral text-ink`}>
            {s.next}
          </Link>
        ) : (
          <button
            type="button"
            disabled={pending}
            onClick={() => arrange(draft)}
            className={`${buttonClass} bg-coral text-ink`}
          >
            {pending ? t.trip.arranging : t.trip.arrange}
          </button>
        )}
        <button type="button" disabled={pending} onClick={unsure} className={secondary}>
          {s.unsure}
        </button>
      </div>
    </section>
  );
}
