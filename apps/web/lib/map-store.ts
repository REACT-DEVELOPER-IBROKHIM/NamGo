import { create } from "zustand";

export type MapCategory = "hotels" | "restaurants" | "sights" | "atms";

/** "finding" moves the map to the user as soon as their position is known */
export type LocationState = "off" | "finding" | "on";

type MapStore = {
  category: MapCategory;
  setCategory: (category: MapCategory) => void;
  selectedId: string | null;
  select: (id: string | null) => void;
  isSatellite: boolean;
  toggleSatellite: () => void;
  location: LocationState;
  setLocation: (location: LocationState) => void;
};

export const useMapStore = create<MapStore>((set) => ({
  category: "hotels",
  setCategory: (category) => set({ category, selectedId: null }),
  selectedId: null,
  // Picking a hotel while still finding the user keeps the map on the hotel
  select: (selectedId) =>
    set(({ location }) => ({
      selectedId,
      location: selectedId && location === "finding" ? "on" : location,
    })),
  isSatellite: false,
  toggleSatellite: () => set((state) => ({ isSatellite: !state.isSatellite })),
  location: "off",
  setLocation: (location) => set({ location }),
}));
