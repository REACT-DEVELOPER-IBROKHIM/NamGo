import type { Atm } from "@namgo/shared";
import { AtmIcon, CloseIcon, PhoneIcon, RouteIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { hoursToday } from "@/lib/restaurants";
import { PIN_COLORS } from "./pin-colors";

type AtmCardProps = { atm: Atm; onClose: () => void };

export function AtmCard({ atm, onClose }: AtmCardProps) {
  const t = useT();
  const name = t.atm.name(atm.bank);
  const [lng, lat] = atm.location.coordinates;
  // Only rendered after a tap, so the server's and browser's clocks never disagree
  const hours = hoursToday(atm.opening_hours);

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

      <div className="flex items-center gap-3 px-1.5 pt-1.5 pr-12">
        <span
          className={`grid size-11 flex-none place-items-center rounded-full text-ink ${PIN_COLORS.atms}`}
        >
          <AtmIcon />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-card-title">{name}</h2>
          <p className="mt-0.5 text-meta text-ink-muted">
            {hours === null
              ? t.atm.hoursUnknown
              : hours === "always"
                ? t.restaurant.openAllDay
                : hours === "closed"
                  ? t.restaurant.closedToday
                  : t.restaurant.today(hours)}
          </p>
        </div>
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
        {atm.phone && (
          <a
            href={`tel:${atm.phone.replaceAll(" ", "")}`}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-sand text-button-md"
          >
            <PhoneIcon />
            {t.hotel.call}
          </a>
        )}
      </div>
    </section>
  );
}
