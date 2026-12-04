import type { Hotel } from "@namgo/shared";
import { useState } from "react";
import { BedIcon } from "@/components/icons";

type HotelPhotoProps = { image: Hotel["images"][number]; alt: string; className: string };

/** The only place that knows how photo URLs work, so moving to our own storage only changes this file */
export function HotelPhoto({ image, alt, className }: HotelPhotoProps) {
  const [hasFailed, setHasFailed] = useState(false);
  // Google resizes on request. One size everywhere lets the browser reuse each photo
  const src = image.source === "google" ? image.url.replace(/=[^=/]*$/, "=w600") : image.url;

  // Google limits how many photos other sites can load, so some will fail
  if (hasFailed) {
    return (
      <span className={`grid place-items-center bg-pink-soft ${className}`}>
        <BedIcon />
      </span>
    );
  }
  return (
    // biome-ignore lint/performance/noImgElement: the photo CDNs already resize
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasFailed(true)}
      className={`bg-line object-cover ${className}`}
    />
  );
}
