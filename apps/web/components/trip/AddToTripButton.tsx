"use client";

import type { TripPick } from "@namgo/shared";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { hasPick } from "@/lib/trip/state";
import { useTripStore } from "@/lib/trip/store";

const TONES = {
  // On a white card
  light: "bg-sand text-ink",
  // On the festival green
  dark: "bg-festival-raised text-on-dark",
  // Over a photo: needs its own ground and lift to read
  photo: "bg-card text-ink shadow-md",
};

/**
 * A round + that adds a place to the trip, and turns into a ✓ that takes it out again.
 * Round, not a text pill: it goes into tight rows and cards, and "Add to my trip" runs
 * past 170px in Uzbek and Russian. The full text is its accessible name. Removing offers Undo
 */
export function AddToTripButton({
  pick,
  name,
  tone = "light",
  size = "md",
  className = "",
}: {
  pick: TripPick;
  name: string;
  tone?: keyof typeof TONES;
  /** md is 48px, lg matches the 56px pill beside it in the hero */
  size?: "md" | "lg";
  className?: string;
}) {
  const t = useT();
  const hydrated = useTripStore((s) => s.hydrated);
  const added = useTripStore((s) => hasPick(s.picks, pick));
  const toggle = useTripStore((s) => s.toggle);
  const label = added ? t.trip.addedLabel(name) : t.trip.addLabel(name);
  return (
    <button
      type="button"
      aria-pressed={added}
      aria-label={label}
      title={added ? t.trip.added : t.trip.add}
      disabled={!hydrated}
      onClick={() => toggle(pick)}
      className={`grid flex-none cursor-pointer place-items-center rounded-full transition duration-150 ease-out disabled:opacity-60 motion-safe:active:scale-[0.94] ${
        size === "lg" ? "size-14" : "size-12"
      } ${added ? "bg-sun text-ink" : TONES[tone]} ${className}`}
    >
      {added ? <CheckIcon /> : <PlusIcon />}
    </button>
  );
}
