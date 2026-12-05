import type { RestaurantSummary } from "@namgo/shared";
import { useState } from "react";
import { CloseIcon, PhoneIcon, RestaurantIcon, RouteIcon, StarIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { hoursToday } from "@/lib/restaurants";
import { HotelGallery } from "./HotelGallery";
import { HotelPhoto } from "./HotelPhoto";

type RestaurantCardProps = { restaurant: RestaurantSummary; onClose: () => void };

export function RestaurantCard({ restaurant, onClose }: RestaurantCardProps) {
  const t = useT();
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const { name, type, cuisines, rating, price, services, images, contacts, location } = restaurant;
  const [lng, lat] = location.coordinates;
  // Cuisine names come from the map sources, in English
  const facts = [t.restaurant.types[type], ...cuisines.slice(0, 2)];
  if (rating.total_reviews > 0) facts.unshift(t.hotel.reviews(rating.total_reviews));
  // Only rendered after a tap, so the server's and browser's clocks never disagree
  const hours = hoursToday(restaurant.opening_hours);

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
                <HotelPhoto
                  image={image}
                  alt=""
                  Fallback={RestaurantIcon}
                  className="h-30 w-full rounded-20"
                />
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
        {price.label && (
          <p className="mt-2 text-label">
            {price.label}
            <span className="text-meta text-ink-muted"> {t.restaurant.perPerson}</span>
          </p>
        )}
        {hours && (
          <p className="mt-0.5 text-meta text-ink-muted">
            {hours === "always"
              ? t.restaurant.openAllDay
              : hours === "closed"
                ? t.restaurant.closedToday
                : t.restaurant.today(hours)}
          </p>
        )}
        {services.length > 0 && (
          <ul className="mt-2.5 flex gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
            {services.map((service) => (
              <li key={service} className="rounded-pill bg-sand px-2.5 py-1 text-meta">
                {t.restaurant.services[service]}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Buttons share the row equally, so another action can join them */}
      <div className="mt-3 flex gap-2">
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-coral text-button-md text-ink"
        >
          <RouteIcon />
          {t.hotel.directions}
        </a>
        {contacts.phone && (
          <a
            href={`tel:${contacts.phone.replaceAll(" ", "")}`}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-sand text-button-md"
          >
            <PhoneIcon />
            {t.hotel.call}
          </a>
        )}
      </div>
      {openPhoto !== null && (
        <HotelGallery
          hotel={restaurant}
          startIndex={openPhoto}
          onClose={() => setOpenPhoto(null)}
          Fallback={RestaurantIcon}
        />
      )}
    </section>
  );
}
