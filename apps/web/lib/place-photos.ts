import type { StaticImageData } from "next/image";
import afsonalarVodiysi from "@/assets/places/afsonalar-vodiysi.jpg";
import baburPark from "@/assets/places/babur-park.jpg";
import chorsuBazaar from "@/assets/places/chorsu-bazaar-namangan.jpg";
import khojaAmin from "@/assets/places/khoja-amin-kabri-mausoleum.jpg";
import mullaKyrgyz from "@/assets/places/mulla-kyrgyz-madrasah.jpg";

// Same approach as dish photos: bundled, keyed by trending place slug. Credits in assets/CREDITS.md
const photos: Record<string, StaticImageData> = {
  "afsonalar-vodiysi": afsonalarVodiysi,
  "babur-park": baburPark,
  "chorsu-bazaar-namangan": chorsuBazaar,
  "khoja-amin-kabri-mausoleum": khojaAmin,
  "mulla-kyrgyz-madrasah": mullaKyrgyz,
};

export function placePhoto(slug: string): StaticImageData | undefined {
  return photos[slug];
}
