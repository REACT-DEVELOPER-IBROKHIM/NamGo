import type { SightFeature } from "@namgo/shared";
import { LandmarkIcon } from "@/components/icons";
import { useLocale } from "@/lib/i18n/client";
import { PIN_COLORS } from "./pin-colors";
import type { PinDetail } from "./pin-layout";

type SightPinProps = { sight: SightFeature; detail: PinDetail; isSelected: boolean };

// Looks like PlacePin. The name sits beside the icon rather than above it, where it would
// cover the 3D building. The invisible ring makes the 32px icon a 44px tap target.
// Zoomed in, CityMap's --pin-lift raises the pin above the building it stands on
export function SightPin({ sight, detail, isSelected }: SightPinProps) {
  // The feature has every language, so switching language needs no new request
  const name = sight.properties.name[useLocale()];

  return (
    <span className="relative block translate-y-(--pin-lift,0px) before:absolute before:-inset-1.5 before:content-['']">
      <span className="sr-only">{name}</span>
      <span
        className={`grid size-8 place-items-center rounded-full border-2 border-card shadow-md transition duration-300 ease-out ${
          isSelected ? "scale-125 bg-festival text-on-dark" : `${PIN_COLORS.sights} text-ink`
        }`}
      >
        <LandmarkIcon width={16} height={16} />
      </span>
      {!isSelected && detail !== "icon" && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 left-full ml-1 flex h-7 max-w-40 items-center rounded-pill bg-card px-2.5 text-button-md text-ink shadow-md transition duration-300 ease-out starting:opacity-0"
        >
          <span className="truncate">{name}</span>
        </span>
      )}
    </span>
  );
}
