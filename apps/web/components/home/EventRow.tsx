import type { CityEvent } from "@namgo/shared";
import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import { AddToTripButton } from "@/components/trip/AddToTripButton";
import { eventPoster } from "@/lib/event-posters";
import { formatDateRange } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { RowThumb } from "./RowThumb";

type Props = { event: CityEvent; index: number; locale: Locale };

export function EventRow({ event, index, locale }: Props) {
  return (
    <article className="group relative isolate flex items-center gap-3.5 rounded-22 bg-card p-3 transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]">
      <RowThumb photo={eventPoster(event.slug)} index={index} />
      <div className="min-w-0 flex-1">
        <p className="text-card-title">
          {/* Stretched over the whole card; the button below sits above it */}
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </p>
        <p className="mt-0.5 truncate text-meta text-ink-muted">
          {formatDateRange(event.startDate, event.endDate, locale)} · {event.venueName}
        </p>
      </div>
      <div className="relative z-10 flex-none">
        <AddToTripButton pick={{ kind: "event", slug: event.slug }} name={event.title} />
      </div>
      <ChevronIcon className="flex-none transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5" />
    </article>
  );
}
