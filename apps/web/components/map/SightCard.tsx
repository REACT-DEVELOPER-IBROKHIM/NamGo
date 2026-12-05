import type { SightFeature } from "@namgo/shared";
import { CloseIcon, LandmarkIcon, RouteIcon } from "@/components/icons";
import { AddToTripButton } from "@/components/trip/AddToTripButton";
import { useLocale, useT } from "@/lib/i18n/client";
import { directionsUrl, type SightDetails } from "@/lib/sights";

type SightCardProps = {
  sight: SightFeature;
  /** From the list endpoint. Missing when it failed, so the card shows what the pin knows */
  details: SightDetails | undefined;
  onClose: () => void;
  /** Only given when the sight has a 3D model */
  onView3d?: () => void;
};

export function SightCard({ sight, details, onClose, onView3d }: SightCardProps) {
  const t = useT();
  // The feature has every language, like the pin, so both always show the same name
  const name = sight.properties.name[useLocale()];
  const { category, district } = sight.properties;
  const facts = [t.sight.categories[category], district].filter(Boolean);
  // Hours and fees are free text, as the sources give them
  const visit = [
    details?.opening_hours && t.sight.hours(details.opening_hours),
    details?.entry_fee && t.sight.fee(details.entry_fee),
  ].filter(Boolean);

  return (
    <section
      aria-label={name}
      className="relative overflow-hidden rounded-28 bg-card p-3 shadow-lg transition duration-300 ease-out starting:opacity-0 motion-safe:starting:translate-y-10"
    >
      <button
        type="button"
        aria-label={t.hotel.close}
        onClick={onClose}
        className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-card"
      >
        <CloseIcon />
      </button>

      <div className="px-1.5 pt-1.5">
        <p className="flex items-center gap-1.5 pr-12 text-meta text-ink-muted">
          <LandmarkIcon width={16} height={16} className="flex-none" />
          <span>{facts.join(" · ")}</span>
        </p>
        <h2 className="mt-1 pr-12 text-card-title">{name}</h2>
        {details?.description && (
          <p className="mt-1.5 line-clamp-4 text-meta">{details.description}</p>
        )}
        {visit.length > 0 && <p className="mt-2 text-meta text-ink-muted">{visit.join(" · ")}</p>}
        {details?.address && <p className="mt-0.5 text-meta text-ink-muted">{details.address}</p>}
        {/* Many points are only the town or village a place is in */}
        {details && !details.location_precise && (
          <p className="mt-0.5 text-meta text-ink-muted">{t.sight.approximate}</p>
        )}
      </div>

      {/* Text buttons share the row equally; the round Add to trip takes its own width */}
      <div className="mt-3 flex gap-2">
        <a
          href={directionsUrl(sight.geometry.coordinates)}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-pill bg-coral px-3 text-button-md whitespace-nowrap text-ink"
        >
          <RouteIcon className="flex-none" />
          {t.hotel.directions}
        </a>
        {onView3d && (
          <button
            type="button"
            onClick={onView3d}
            className="flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-pill bg-sand px-3 text-button-md whitespace-nowrap"
          >
            <LandmarkIcon className="flex-none" />
            {t.sight.view3d}
          </button>
        )}
        <AddToTripButton pick={{ kind: "sight", slug: sight.properties.slug }} name={name} />
      </div>
    </section>
  );
}
