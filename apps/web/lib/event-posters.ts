import type { StaticImageData } from "next/image";
import eveningConcerts2026 from "@/assets/events/evening-concerts-2026.jpg";
import fashionWeek2026 from "@/assets/events/fashion-week-2026.jpg";
import flowerFestival2026 from "@/assets/events/flower-festival-2026.jpg";
import flowerPhotoWalk2026 from "@/assets/events/flower-photo-walk-2026.jpg";
import openingCarParade2026 from "@/assets/events/opening-car-parade-2026.jpg";

// Bundled with the web app until events get hosted images; keyed by event slug. Credits in assets/CREDITS.md
const posters: Record<string, StaticImageData> = {
  "flower-festival-2026": flowerFestival2026,
  "opening-car-parade-2026": openingCarParade2026,
  "evening-concerts-2026": eveningConcerts2026,
  "fashion-week-2026": fashionWeek2026,
  "flower-photo-walk-2026": flowerPhotoWalk2026,
};

export function eventPoster(slug: string): StaticImageData | undefined {
  return posters[slug];
}
