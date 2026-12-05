"use client";

import type { ArrangeRequest } from "@namgo/shared";
import { type ReactNode, useRef, useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { type ArrangeResult, arrangeTripAction } from "@/lib/trip/actions";
import { applyArrange } from "@/lib/trip/state";
import { useTripStore } from "@/lib/trip/store";

export type ArrangeJob = {
  request: ArrangeRequest;
  /** "commit" (the default) offers Undo; "replace" is for a change the visitor didn't make */
  apply?: "commit" | "replace";
  /** Runs once the new trip is in the store */
  onDone?: () => void;
};

export type Arranger = {
  pending: boolean;
  /** Sends the request unless one is already on its way */
  run: (job: ArrangeJob) => void;
  /** "We couldn't arrange your days" with Retry, after a failure; null otherwise */
  error: ReactNode;
};

/**
 * Arranges the trip on the server and puts the answer in the store. On a failure the trip
 * stays as it was, and `error` offers Retry with the same request
 */
export function useArrange(): Arranger {
  const t = useT();
  const [pending, startTransition] = useTransition();
  // Set at once, before React re-renders with `pending`, so a double tap sends one request
  const busy = useRef(false);
  const [failed, setFailed] = useState<ArrangeJob | null>(null);

  function run(job: ArrangeJob) {
    if (busy.current) return;
    busy.current = true;
    setFailed(null);
    startTransition(async () => {
      try {
        let result: ArrangeResult;
        try {
          result = await arrangeTripAction(job.request);
        } catch {
          // The action itself didn't reach the server, as when the phone is offline
          result = { ok: false };
        }
        if (!result.ok) {
          setFailed(job);
          return;
        }
        const s = useTripStore.getState();
        const current = {
          picks: s.picks,
          prefs: job.request.prefs,
          layout: s.layout,
          trip: s.trip,
          tripLocale: s.tripLocale,
          stale: s.stale,
        };
        const next = applyArrange(current, result, job.request.picks);
        if (job.apply === "replace") s.replace(next);
        else s.commit(next);
        job.onDone?.();
      } finally {
        busy.current = false;
      }
    });
  }

  const error = failed && (
    <div role="alert" className="mt-4 rounded-24 bg-coral-soft p-4">
      <p className="text-plan-body">{t.trip.arrangeFailed}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(failed)}
        className="mt-3 flex min-h-12 cursor-pointer items-center rounded-pill bg-ink px-6 text-plan-body text-on-dark disabled:opacity-60"
      >
        {t.trip.retry}
      </button>
    </div>
  );

  return { pending, run, error };
}
