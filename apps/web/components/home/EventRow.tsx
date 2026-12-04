import type { CityEvent } from "@namgo/shared";
import Link from "next/link";
import { ChevronIcon } from "@/components/icons";
import { formatDateRange } from "@/lib/format";
import { rowPetalAt } from "./petals";

export function EventRow({ event, index }: { event: CityEvent; index: number }) {
  const petal = rowPetalAt(index);
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group flex items-center gap-3.5 rounded-22 bg-card p-3 transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
    >
      <div
        aria-hidden="true"
        className={`relative size-14.5 flex-none overflow-hidden rounded-18 ${petal.ground}`}
      >
        <div className={`absolute top-3.5 left-3.5 size-7.5 ${petal.shape} ${petal.petal}`} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-card-title">{event.title}</p>
        <p className="mt-0.5 truncate text-meta text-ink-muted">
          {formatDateRange(event.startDate, event.endDate)} · {event.venueName}
        </p>
      </div>
      <ChevronIcon className="flex-none transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5" />
    </Link>
  );
}
