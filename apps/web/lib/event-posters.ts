import type { StaticImageData } from "next/image";
import flowerFestival2026 from "@/assets/events/flower-festival-2026.jpg";

// Bundled with the web app until events get hosted images; keyed by event slug
const posters: Record<string, StaticImageData> = {
  "flower-festival-2026": flowerFestival2026,
};

export function eventPoster(slug: string): StaticImageData | undefined {
  return posters[slug];
}
