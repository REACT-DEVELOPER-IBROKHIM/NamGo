"use client";

import { useEffect } from "react";
import { useT } from "@/lib/i18n/client";
import { useTripStore } from "@/lib/trip/store";

const SHOW_MS = 6000;

/** "Trip updated · Undo" for 6 seconds after a removal or a replaced trip. `offset` is a bottom-* class */
export function UndoToast({ offset }: { offset: string }) {
  const t = useT();
  const toastAt = useTripStore((s) => s.toastAt);
  const undoLast = useTripStore((s) => s.undoLast);
  const dismissToast = useTripStore((s) => s.dismissToast);

  // The store holds the time, so a toast that remounts on navigation still ends 6s after the change
  useEffect(() => {
    if (toastAt === null) return;
    const left = toastAt + SHOW_MS - Date.now();
    if (left <= 0) {
      dismissToast();
      return;
    }
    const timer = setTimeout(dismissToast, left);
    return () => clearTimeout(timer);
  }, [toastAt, dismissToast]);

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4 ${offset}`}
    >
      {toastAt !== null && Date.now() - toastAt < SHOW_MS && (
        <div className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-pill bg-ink py-1 pr-1 pl-5 text-plan-body text-on-dark shadow-lg">
          <span>{t.trip.undo.message}</span>
          <button
            type="button"
            onClick={undoLast}
            className="min-h-12 cursor-pointer rounded-pill bg-sun px-5 text-plan-body font-bold text-ink"
          >
            {t.trip.undo.action}
          </button>
        </div>
      )}
    </div>
  );
}
