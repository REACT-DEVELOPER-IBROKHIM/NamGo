import type { Hotel } from "@namgo/shared";

export const formatPrice = (amount: number, notation: "standard" | "compact" = "standard") =>
  `${new Intl.NumberFormat("en-US", { notation }).format(amount)} UZS`;

/** "bed_and_breakfast" to "Bed and breakfast" */
export function hotelTypeName(type: Hotel["type"]) {
  const words = type.replaceAll("_", " ");
  return words[0].toUpperCase() + words.slice(1);
}
