"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { useTripStore } from "@/lib/trip/store";

const SHOW_MS = 6000;

/** "Trip updated · Undo" for 6 seconds after a removal or a replaced trip */
export function UndoToast() {
  const t = useT();
  const toastAt = useTripStore((s) => s.toastAt);
  const undoLast = useTripStore((s) => s.undoLast);
  // The time the toast was dismissed for; a newer toastAt shows it again
  const [hiddenFor, setHiddenFor] = useState<number | null>(null);
  const visible = toastAt !== null && toastAt !== hiddenFor;

  useEffect(() => {
    if (toastAt === null) return;
    const timer = setTimeout(() => setHiddenFor(toastAt), SHOW_MS);
    return () => clearTimeout(timer);
  }, [toastAt]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4"
    >
      {visible && (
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
