import type { Hotel } from "@namgo/shared";
import { BedIcon, StarIcon } from "@/components/icons";
import { formatPrice } from "@/lib/hotels";
import { HotelPhoto } from "./HotelPhoto";
import type { PinDetail } from "./pin-layout";

type HotelPinProps = { hotel: Hotel; detail: PinDetail; isSelected: boolean };

// The icon never changes or moves. The rest appears around it, so zooming feels steady
export function HotelPin({ hotel, detail, isSelected }: HotelPinProps) {
  const { name, rating, price, images } = hotel;
  const appear =
    "absolute bg-card text-ink shadow-md transition duration-300 ease-out starting:opacity-0";
  const score = rating.average !== null && (
    <span className="flex items-center gap-1">
      <StarIcon />
      {rating.average.toFixed(1)}
    </span>
  );

  return (
    <span className="relative block">
      <span className="sr-only">{name}</span>
      <span
        className={`grid size-8 place-items-center rounded-full border-2 border-card shadow-md transition duration-300 ease-out ${
          isSelected ? "scale-125 bg-festival text-on-dark" : "bg-coral text-ink"
        }`}
      >
        <BedIcon width={16} height={16} />
      </span>

      {/* The selected hotel's details are already in the panel */}
      {!isSelected && detail === "label" && score && (
        <span
          className={`top-0.5 left-full ml-1 flex h-7 items-center rounded-pill px-2.5 text-button-md ${appear}`}
        >
          {score}
        </span>
      )}

      {!isSelected && detail === "card" && (
        <span
          className={`bottom-full left-1/2 mb-1.5 block w-43 -translate-x-1/2 overflow-hidden rounded-20 p-1.5 text-left ${appear}`}
        >
          {images[0] && <HotelPhoto image={images[0]} alt="" className="h-22 w-full rounded-16" />}
          <span aria-hidden="true" className="block truncate px-1.5 pt-1.5 text-button-md">
            {name}
          </span>
          <span className="flex items-center gap-1.5 px-1.5 pb-1 text-meta">
            {score}
            {price.min !== null && formatPrice(price.min, "compact")}
          </span>
        </span>
      )}
    </span>
  );
}
