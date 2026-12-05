"use client";

import type { TripPick } from "@namgo/shared";
import { useT } from "@/lib/i18n/client";
import { hasPick } from "@/lib/trip/state";
import { useTripStore } from "@/lib/trip/store";

/** A pill that adds a place to the trip, or takes it out again. Removing offers Undo */
export function AddToTripButton({
  pick,
  name,
  tone = "light",
}: {
  pick: TripPick;
  name: string;
  tone?: "light" | "dark";
}) {
  const t = useT();
  const hydrated = useTripStore((s) => s.hydrated);
  const added = useTripStore((s) => hasPick(s.picks, pick));
  const toggle = useTripStore((s) => s.toggle);
  const palette = added
    ? "bg-sun text-ink"
    : tone === "dark"
      ? "bg-festival-raised text-on-dark"
      : "bg-sand text-ink";
  return (
    <button
      type="button"
      aria-pressed={added}
      aria-label={added ? t.trip.addedLabel(name) : t.trip.addLabel(name)}
      disabled={!hydrated}
      onClick={() => toggle(pick)}
      className={`flex min-h-12 cursor-pointer items-center justify-center rounded-pill px-4 text-button-md transition-transform duration-150 ease-out disabled:opacity-60 motion-safe:active:scale-[0.98] ${palette}`}
    >
      {added ? t.trip.added : t.trip.add}
    </button>
  );
}
