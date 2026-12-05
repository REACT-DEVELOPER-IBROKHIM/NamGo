import type { Hotel } from "@namgo/shared";
import type { ComponentType, SVGProps } from "react";
import { BadgeIcon, StarIcon } from "@/components/icons";
import { HotelPhoto } from "./HotelPhoto";
import type { PinDetail } from "./pin-layout";

type PlacePinProps = {
  name: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** The icon's background when not selected, from PIN_COLORS */
  color: string;
  /** Average rating out of 5 */
  score: number | null;
  photo: Hotel["images"][number] | undefined;
  /** A short price, shown on the card */
  price: string | null;
  /** The badge's text, for a hotel the map singles out, such as a top-rated one */
  badge?: string | null;
  detail: PinDetail;
  isSelected: boolean;
};

// The icon never changes or moves. The rest appears around it, so zooming feels steady.
// Sizes must stay in step with pin-layout.ts
export function PlacePin({
  name,
  Icon,
  color,
  score,
  photo,
  price,
  badge = null,
  detail,
  isSelected,
}: PlacePinProps) {
  const appear =
    "absolute bg-card text-ink shadow-md transition duration-300 ease-out starting:opacity-0";
  const rating = score !== null && (
    <span className="flex items-center gap-1">
      <StarIcon />
      {score.toFixed(1)}
    </span>
  );

  return (
    <span className="relative block">
      <span className="sr-only">{badge ? `${name}, ${badge}` : name}</span>
      <span
        className={`grid size-8 place-items-center rounded-full border-2 shadow-md transition duration-300 ease-out ${
          badge ? "border-hotel-badge" : "border-card"
        } ${isSelected ? "scale-125 bg-festival text-on-dark" : `${color} text-ink`}`}
      >
        <Icon width={16} height={16} />
      </span>
      {badge && (
        <span className="absolute -top-2.5 -right-2.5 grid size-5.5 place-items-center rounded-full border-2 border-card bg-hotel-badge text-on-dark shadow-md">
          <BadgeIcon width={13} height={13} strokeWidth={2.8} />
        </span>
      )}

      {/* The selected place's details are already in the panel */}
      {!isSelected && detail === "label" && rating && (
        <span
          className={`top-0.5 left-full ml-1 flex h-7 items-center rounded-pill px-2.5 text-button-md ${appear}`}
        >
          {rating}
        </span>
      )}

      {!isSelected && detail === "card" && (
        <span
          className={`bottom-full left-1/2 mb-1.5 block w-43 -translate-x-1/2 overflow-hidden rounded-20 p-1.5 text-left ${appear}`}
        >
          {photo && (
            <HotelPhoto image={photo} alt="" Fallback={Icon} className="h-22 w-full rounded-16" />
          )}
          {badge && (
            <span
              aria-hidden="true"
              className={`flex w-fit max-w-full items-center gap-1 rounded-pill bg-hotel-badge py-0.5 pr-2 pl-1.5 text-badge text-on-dark shadow-md ${
                photo ? "absolute top-3 left-3" : "mx-1.5 mt-1"
              }`}
            >
              <BadgeIcon width={12} height={12} strokeWidth={2.8} className="flex-none" />
              <span className="truncate">{badge}</span>
            </span>
          )}
          <span aria-hidden="true" className="block truncate px-1.5 pt-1.5 text-button-md">
            {name}
          </span>
          <span className="flex items-center gap-1.5 truncate px-1.5 pb-1 text-meta">
            {rating}
            {price}
          </span>
        </span>
      )}
    </span>
  );
}
