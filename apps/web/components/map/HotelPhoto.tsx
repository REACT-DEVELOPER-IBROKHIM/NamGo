import type { Hotel } from "@namgo/shared";
import { type ComponentType, type SVGProps, useState } from "react";
import { BedIcon } from "@/components/icons";

type HotelPhotoProps = {
  image: Hotel["images"][number];
  alt: string;
  /** Larger, and not cropped */
  isFullSize?: boolean;
  /** Shown when the photo fails to load */
  Fallback?: ComponentType<SVGProps<SVGSVGElement>>;
  className: string;
};

/** The only place that knows how photo URLs work, so moving to our own storage only changes this file */
export function HotelPhoto({
  image,
  alt,
  isFullSize = false,
  Fallback = BedIcon,
  className,
}: HotelPhotoProps) {
  const [hasFailed, setHasFailed] = useState(false);
  // Google resizes on request. One small size everywhere lets the browser reuse each photo
  const size = isFullSize ? "=w1600" : "=w600";
  const src = image.source === "google" ? image.url.replace(/=[^=/]*$/, size) : image.url;

  // Google limits how many photos other sites can load, so some will fail
  if (hasFailed) {
    return (
      <span className={`grid place-items-center ${isFullSize ? "" : "bg-pink-soft"} ${className}`}>
        <Fallback />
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
      className={`${isFullSize ? "object-contain" : "bg-line object-cover"} ${className}`}
    />
  );
}
