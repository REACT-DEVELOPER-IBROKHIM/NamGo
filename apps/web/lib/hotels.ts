import type { Hotel } from "@namgo/shared";

export const formatPrice = (amount: number, notation: "standard" | "compact" = "standard") =>
  `${new Intl.NumberFormat("en-US", { notation }).format(amount)} UZS`;

/** Fewer reviews than this, and one happy guest could put a hotel on top */
const MIN_REVIEWS = 20;

/** Hotels the team took the badge off. They leave a gap, so no other hotel moves up to take it */
const NO_BADGE = new Set(["leore-hotel"]);

/** The slugs of the best-rated hotels by their Google and Yandex average, most reviews first on a tie */
export function topRatedSlugs(hotels: Hotel[], count = 5): string[] {
  return hotels
    .filter(({ rating }) => rating.average !== null && rating.total_reviews >= MIN_REVIEWS)
    .toSorted(
      (a, b) =>
        (b.rating.average ?? 0) - (a.rating.average ?? 0) ||
        b.rating.total_reviews - a.rating.total_reviews,
    )
    .slice(0, count)
    .map(({ slug }) => slug)
    .filter((slug) => !NO_BADGE.has(slug));
}
