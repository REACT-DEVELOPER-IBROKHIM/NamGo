import type { StaticImageData } from "next/image";
import kazanKabob from "@/assets/dishes/kazan-kabob.jpg";
import moshkichiri from "@/assets/dishes/moshkichiri.jpg";
import shashlik from "@/assets/dishes/shashlik.jpg";
import tandirSomsa from "@/assets/dishes/tandir-somsa.jpg";
import weddingPlov from "@/assets/dishes/wedding-plov.jpg";

// Same approach as event posters: bundled, keyed by trending slug. Credits in assets/CREDITS.md
const photos: Record<string, StaticImageData> = {
  "wedding-plov": weddingPlov,
  "tandir-somsa": tandirSomsa,
  "kazan-kabob": kazanKabob,
  shashlik,
  moshkichiri,
};

export function dishPhoto(slug: string): StaticImageData | undefined {
  return photos[slug];
}
