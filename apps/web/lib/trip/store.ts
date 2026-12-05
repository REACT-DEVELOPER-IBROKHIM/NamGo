import type { TripPick, TripPrefs } from "@namgo/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EMPTY_TRIP, sanitize, type TripState, togglePick } from "./state.ts";

type TripStore = TripState & {
  /** The phone's saved trip has been read; screens show a skeleton until then */
  hydrated: boolean;
  /** The state before the last change, for the Undo toast */
  undo: TripState | null;
  /** When the Undo toast was last asked for; not saved */
  toastAt: number | null;
  toggle: (pick: TripPick) => void;
  setPrefs: (prefs: TripPrefs) => void;
  /** Replaces the trip, keeping the current one for undo */
  commit: (next: TripState) => void;
  /** Replaces the trip without an Undo, for a change the visitor didn't make (a new language) */
  replace: (next: TripState) => void;
  /** Hides the Undo toast; what it would undo is no longer offered */
  dismissToast: () => void;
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
      toastAt: null,
      toggle: (pick) =>
        set((s) => {
          const next = togglePick(fields(s), pick);
          // Only a removal can be undone
          if (next.picks.length < s.picks.length) {
            return { ...next, undo: fields(s), toastAt: Date.now() };
          }
          // An add takes no snapshot, so an older one would drop it on Undo
          if (next.picks.length > s.picks.length) return { ...next, undo: null, toastAt: null };
          return next;
        }),
      // No snapshot of its own either: Undo can only undo the latest change
      setPrefs: (prefs) => set({ prefs, undo: null, toastAt: null }),
      dismissToast: () => set({ undo: null, toastAt: null }),
      commit: (next) => set({ ...next, undo: fields(get()), toastAt: Date.now() }),
      replace: (next) => set(fields(next)),
      undoLast: () => {
        const { undo } = get();
        if (undo) set({ ...undo, undo: null, toastAt: null });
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
