import type { CityEvent } from "@namgo/shared";
import Image from "next/image";
import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import { eventPoster } from "@/lib/event-posters";
import { formatDateRange } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { rowPetalAt } from "./petals";

type Props = { event: CityEvent; index: number; locale: Locale };

export function EventRow({ event, index, locale }: Props) {
  const petal = rowPetalAt(index);
  const poster = eventPoster(event.slug);
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex items-center gap-3.5 rounded-22 bg-card p-3 transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
    >
      <div
        aria-hidden="true"
        className={`relative size-14.5 flex-none overflow-hidden rounded-18 ${petal.ground}`}
      >
        {poster ? (
          <Image
            src={poster}
            alt=""
            fill
            placeholder="blur"
            sizes="58px"
            className="object-cover"
          />
        ) : (
          <div className={`absolute top-3.5 left-3.5 size-7.5 ${petal.shape} ${petal.petal}`} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-card-title">{event.title}</p>
        <p className="mt-0.5 truncate text-meta text-ink-muted">
          {formatDateRange(event.startDate, event.endDate, locale)} · {event.venueName}
        </p>
      </div>
      <ChevronIcon className="flex-none transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5" />
    </Link>
  );
}
