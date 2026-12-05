import type { StaticImageData } from "next/image";
import afsonaLand from "@/assets/spots/afsona-land.jpg";
import akhsikent from "@/assets/spots/akhsikent.jpg";
import chustKnives from "@/assets/spots/chust-knives.jpg";
import chustOsh from "@/assets/spots/chust-osh.jpg";

// Same approach as place photos: bundled, keyed by spot slug. Credits in assets/CREDITS.md
const photos: Record<string, StaticImageData> = {
  akhsikent,
  "chust-knives": chustKnives,
  "chust-osh": chustOsh,
  "afsona-land": afsonaLand,
};

export function spotPhoto(slug: string): StaticImageData | undefined {
  return photos[slug];
}
