"use client";

import type { TripPick } from "@namgo/shared";
import { CloseIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { pickKey } from "@/lib/trip/names";
import { useTripStore } from "@/lib/trip/store";

/** The places picked so far, each with a 48px remove button (Undo brings it back) */
export function PickList({ picks, names }: { picks: TripPick[]; names: Record<string, string> }) {
  const t = useT();
  const toggle = useTripStore((s) => s.toggle);
  return (
    <ul className="flex flex-col gap-2">
      {picks.map((pick) => {
        const name = names[pickKey(pick)] ?? pick.slug;
        return (
          <li
            key={pickKey(pick)}
            className="flex min-h-14 items-center gap-2 rounded-22 bg-card py-1 pr-1 pl-4"
          >
            <span className="min-w-0 flex-1 text-plan-body">{name}</span>
            <button
              type="button"
              aria-label={t.trip.picks.remove(name)}
              onClick={() => toggle(pick)}
              className="grid size-12 flex-none cursor-pointer place-items-center rounded-full bg-sand"
            >
              <CloseIcon />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
