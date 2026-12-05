import type { MapCategory } from "@/lib/map-store";

/**
 * Each category's pin color, so places of different kinds can be told apart at a glance.
 * The category buttons use the same colors, as a legend. Ink icons read on all four.
 * Full class names, so Tailwind finds them
 */
export const PIN_COLORS: Record<MapCategory, string> = {
  hotels: "bg-coral",
  restaurants: "bg-sun",
  sights: "bg-pink",
  atms: "bg-sky",
};
