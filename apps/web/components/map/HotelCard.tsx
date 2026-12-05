import type { Hotel } from "@namgo/shared";
import { useState } from "react";
import { CloseIcon, PhoneIcon, RouteIcon, StarIcon } from "@/components/icons";
import { AddToTripButton } from "@/components/trip/AddToTripButton";
import { formatPrice, type HotelBadgeKind } from "@/lib/hotels";
import { useT } from "@/lib/i18n/client";
import { HotelBadge } from "./HotelBadge";
import { HotelGallery } from "./HotelGallery";
import { HotelPhoto } from "./HotelPhoto";

type HotelCardProps = { hotel: Hotel; badge: HotelBadgeKind | null; onClose: () => void };

export function HotelCard({ hotel, badge, onClose }: HotelCardProps) {
  const t = useT();
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const { name, type, stars, city, rating, price, images, amenities, contacts, location } = hotel;
  const [lng, lat] = location.coordinates;
  const facts = [t.hotel.types[type], city];
  if (stars !== null) facts.unshift(t.hotel.stars(stars));
  if (rating.total_reviews > 0) facts.unshift(t.hotel.reviews(rating.total_reviews));

  return (
    <section
      aria-label={name}
      className="relative overflow-hidden rounded-28 bg-card p-3 shadow-lg transition duration-300 ease-out starting:opacity-0 motion-safe:starting:translate-y-10"
    >
      {images.length > 0 && (
        <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-20 [scrollbar-width:none]">
          {images.map((image, i) => (
            <li key={image.url} className="w-[85%] flex-none snap-start only:w-full">
              <button
                type="button"
                aria-label={`${name}, ${i + 1}/${images.length}`}
                aria-haspopup="dialog"
                onClick={() => {
                  // Gives the browser's Back button something to close
                  window.history.pushState(null, "");
                  setOpenPhoto(i);
                }}
                className="block w-full cursor-pointer"
              >
                <HotelPhoto image={image} alt="" className="h-30 w-full rounded-20" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        aria-label={t.hotel.close}
        onClick={onClose}
        className="absolute top-5 right-5 grid size-11 cursor-pointer place-items-center rounded-full bg-card"
      >
        <CloseIcon />
      </button>

      <div className="px-1.5 pt-3">
        {badge && <HotelBadge kind={badge} className="mb-2" />}
        <h2 className="pr-12 text-card-title">{name}</h2>
        <p className="mt-1 flex items-center gap-x-1.5 text-meta text-ink-muted">
          {rating.average !== null && (
            <span className="flex items-center gap-1 font-bold text-ink">
              <StarIcon />
              {rating.average.toFixed(1)}
            </span>
          )}
          <span>{facts.join(" · ")}</span>
        </p>
        {price.min !== null && (
          <>
            <p className="mt-2 text-label">
              {t.hotel.priceFrom(formatPrice(price.min))}
              <span className="text-meta text-ink-muted"> {t.hotel.perNight}</span>
            </p>
            {price.note && <p className="text-meta text-ink-muted">{price.note}</p>}
          </>
        )}
        {amenities.length > 0 && (
          <ul className="mt-2.5 flex gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
            {amenities.map((amenity) => (
              <li key={amenity} className="rounded-pill bg-sand px-2.5 py-1 text-meta">
                {amenity}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-pill bg-coral px-3 text-button-md whitespace-nowrap text-ink"
        >
          <RouteIcon className="flex-none" />
          {t.hotel.directions}
        </a>
        {contacts.phone && (
          <a
            href={`tel:${contacts.phone.replaceAll(" ", "")}`}
            className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-pill bg-sand px-3 text-button-md whitespace-nowrap"
          >
            <PhoneIcon className="flex-none" />
            {t.hotel.call}
          </a>
        )}
        <AddToTripButton pick={{ kind: "hotel", slug: hotel.slug }} name={hotel.name} />
      </div>
      {openPhoto !== null && (
        <HotelGallery hotel={hotel} startIndex={openPhoto} onClose={() => setOpenPhoto(null)} />
      )}
    </section>
  );
}
