import type { CityEvent } from "@namgo/shared";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import type { EventStatus } from "@/lib/event-status";
import { formatDateRange } from "@/lib/format";

function StatusLine({ status }: { status: EventStatus }) {
  if (status.kind === "live") {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-coral px-2.5 py-1.5 text-badge text-ink">
          <span className="size-1.75 rounded-full bg-ink" />
          LIVE NOW
        </span>
        <span className="text-meta font-semibold text-on-festival-muted">
          Day {status.day} of {status.totalDays}
        </span>
      </div>
    );
  }
  const label =
    status.kind === "ended"
      ? "ENDED"
      : status.daysUntil === 1
        ? "OPENS TOMORROW"
        : `OPENS IN ${status.daysUntil} DAYS`;
  const tone = status.kind === "ended" ? "bg-festival-raised text-on-dark" : "bg-sun text-ink";
  return (
    <span className={`self-start rounded-pill px-2.5 py-1.5 text-badge ${tone}`}>{label}</span>
  );
}

export function FestivalHero({ event, status }: { event: CityEvent; status: EventStatus }) {
  return (
    // isolate + -z-10 keeps the decoration under the text without positioning the text,
    // so the title link's ::after can stretch over the whole card
    <article className="on-dark relative isolate mx-4 flex h-110 flex-col justify-end gap-3 overflow-hidden rounded-32 bg-festival p-5.5 text-on-dark">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute -top-17.5 -right-17.5 size-62.5 rounded-full bg-coral" />
        <div className="absolute top-10 right-30 h-15 w-30 rounded-b-full bg-pink" />
        <div className="absolute top-42 right-7 size-21 rounded-[84px_0] bg-sun" />
        <div className="absolute top-29.5 right-37.5 size-7.5 rounded-full bg-sun" />
        <div className="absolute top-37.5 -left-7.5 size-27.5 rounded-full border-14 border-festival-raised" />
        {event.edition && (
          <div className="absolute top-9 right-10 font-display text-numeral-xl text-festival">
            {event.edition}
          </div>
        )}
      </div>

      <StatusLine status={status} />
      <h2 className="font-display text-hero-title">
        <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
          {event.title}
        </Link>
      </h2>
      <p className="text-body-lg text-on-festival-muted">
        {formatDateRange(event.startDate, event.endDate)} · {event.venueName}
      </p>
      {/* Own link raised above the card-wide one (links can't nest); hidden once there's nothing to plan */}
      {status.kind !== "ended" && (
        <Link
          href={`/events/${event.slug}/plan`}
          className="group relative z-10 mt-1 flex h-14 items-center justify-between rounded-pill bg-card pr-2 pl-5.5 text-ink transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
        >
          <span className="text-card-title">Plan my visit</span>
          <span className="flex size-10.5 items-center justify-center rounded-pill bg-ink text-on-dark transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-1">
            <ArrowIcon />
          </span>
        </Link>
      )}
    </article>
  );
}
