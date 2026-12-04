import type { CityEvent } from "@namgo/shared";
import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "@/components/icons";
import { eventPoster } from "@/lib/event-posters";
import type { EventStatus } from "@/lib/event-status";
import { formatDateRange } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getLocale, getT } from "@/lib/i18n/server";

// Labels are sentence case in the dictionaries; CSS uppercases them per the page language
function StatusLine({ status, t }: { status: EventStatus; t: Dictionary["status"] }) {
  if (status.kind === "live") {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-pill bg-coral px-2.5 py-1.5 text-badge uppercase text-ink">
          <span className="size-1.75 rounded-full bg-ink" />
          {t.live}
        </span>
        <span className="text-meta font-semibold text-on-festival-muted">
          {t.dayOf(status.day, status.totalDays)}
        </span>
      </div>
    );
  }
  const label = status.kind === "ended" ? t.ended : t.opensIn(status.daysUntil);
  const tone = status.kind === "ended" ? "bg-festival-raised text-on-dark" : "bg-sun text-ink";
  return (
    <span className={`self-start rounded-pill px-2.5 py-1.5 text-badge uppercase ${tone}`}>
      {label}
    </span>
  );
}

// Fallback art for events without a poster
function Shapes({ edition }: { edition?: number }) {
  return (
    <>
      <div className="absolute -top-15 -right-15 size-47.5 rounded-full bg-coral" />
      <div className="absolute top-6 right-25 h-11 w-22 rounded-b-full bg-pink" />
      <div className="absolute top-24 right-3 size-12 rounded-[48px_0] bg-sun" />
      <div className="absolute top-21 right-34 size-6 rounded-full bg-sun" />
      <div className="absolute -top-8 -left-8 size-24 rounded-full border-12 border-festival-raised" />
      {edition && (
        <div className="absolute top-4 right-7 font-display text-numeral-lg text-festival">
          {edition}
        </div>
      )}
    </>
  );
}

export async function FestivalHero({ event, status }: { event: CityEvent; status: EventStatus }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const poster = eventPoster(event.slug);
  return (
    // isolate + -z-10 keeps the decoration under the text without positioning the text,
    // so the title link's ::after can stretch over the whole card
    <article className="on-dark relative isolate mx-4 flex h-85 flex-col justify-end gap-3 overflow-hidden rounded-32 bg-festival p-5.5 text-on-dark">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {poster ? (
          <>
            {/* Above the fold on Home, so it's the LCP image: preload it */}
            <Image
              src={poster}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(max-width: 480px) 100vw, 448px"
              className="object-cover"
            />
            {/* Festival green fades in behind the text so it reads over any photo */}
            <div className="absolute inset-0 bg-linear-to-t from-festival from-25% via-festival/70 via-55% to-transparent to-80%" />
          </>
        ) : (
          <Shapes edition={event.edition} />
        )}
      </div>

      <StatusLine status={status} t={t.status} />
      <h2 className="font-display text-hero-title">
        <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
          {event.title}
        </Link>
      </h2>
      <p className="text-body-lg text-on-festival-muted">
        {formatDateRange(event.startDate, event.endDate, locale)} · {event.venueName}
      </p>
      {/* Own link raised above the card-wide one (links can't nest); hidden once there's nothing to plan */}
      {status.kind !== "ended" && (
        <Link
          href={`/events/${event.slug}/plan`}
          className="group relative z-10 mt-1 flex h-14 items-center justify-between rounded-pill bg-card pr-2 pl-5.5 text-ink transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
        >
          <span className="text-card-title">{t.event.planVisit}</span>
          <span className="flex size-10.5 items-center justify-center rounded-pill bg-ink text-on-dark transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-1">
            <ArrowIcon />
          </span>
        </Link>
      )}
    </article>
  );
}
