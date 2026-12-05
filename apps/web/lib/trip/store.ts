import type { TripPick, TripPrefs } from "@namgo/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EMPTY_TRIP, sanitize, type TripState, togglePick } from "./state.ts";

type TripStore = TripState & {
  /** The phone's saved trip has been read; screens show a skeleton until then */
  hydrated: boolean;
  /** The state before the last change, for the Undo toast */
  undo: TripState | null;
  toggle: (pick: TripPick) => void;
  setPrefs: (prefs: TripPrefs) => void;
  /** Replaces the trip, keeping the current one for undo */
  commit: (next: TripState) => void;
  undoLast: () => void;
  clear: () => void;
};

const fields = (s: TripState): TripState => ({
  picks: s.picks,
  prefs: s.prefs,
  layout: s.layout,
  trip: s.trip,
  tripLocale: s.tripLocale,
  stale: s.stale,
});

// skipHydration: the server renders the empty trip, and TripHydrator reads the phone's copy after mount
export const useTripStore = create<TripStore>()(
  persist<TripStore, [], [], TripState>(
    (set, get) => ({
      ...EMPTY_TRIP,
      hydrated: false,
      undo: null,
      toggle: (pick) => set((s) => togglePick(fields(s), pick)),
      setPrefs: (prefs) => set({ prefs }),
      commit: (next) => set({ ...next, undo: fields(get()) }),
      undoLast: () => {
        const { undo } = get();
        if (undo) set({ ...undo, undo: null });
      },
      clear: () => get().commit(EMPTY_TRIP),
    }),
    {
      name: "namgo-trip-v1",
      version: 1,
      skipHydration: true,
      partialize: fields,
      merge: (persisted, current) => ({ ...current, ...sanitize(persisted) }),
      onRehydrateStorage: () => () => useTripStore.setState({ hydrated: true }),
    },
  ),
);
