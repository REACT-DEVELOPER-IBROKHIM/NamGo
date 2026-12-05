import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { ArrowIcon } from "@/components/icons";
import { ProgramView } from "@/components/program/ProgramView";
import { getEvents, getProgram } from "@/lib/api";
import { now } from "@/lib/clock";
import { eventStatus } from "@/lib/event-status";
import { festivalDay, formatDateRange } from "@/lib/format";
import { getLocale, getT, titleFrom } from "@/lib/i18n/server";
import { festivalDays, pickDay } from "@/lib/program";

export const generateMetadata = titleFrom((t) => t.program.title);

// Nested under the event so the program always knows which event it's for
export default async function ProgramPage({
  params,
  searchParams,
}: PageProps<"/events/[id]/program">) {
  const [{ id }, { day }, t, locale] = await Promise.all([
    params,
    searchParams,
    getT(),
    getLocale(),
  ]);
  const [events, items] = await Promise.all([getEvents(), getProgram(id)]);
  const event = events.find((e) => e.slug === id);
  if (!event) notFound();

  const clock = now();
  const days = festivalDays(event.startDate, event.endDate);

  return (
    <>
      <header className="flex items-start gap-3 px-5 pt-5 pb-2">
        <BackLink href="/" />
        <div className="min-w-0 pt-0.5">
          <p className="text-eyebrow uppercase text-coral-text">{t.program.title}</p>
          <h1 className="mt-1 font-display text-form-title text-balance">{event.title}</h1>
          <p className="mt-1 text-meta text-ink-muted">
            {formatDateRange(event.startDate, event.endDate, locale)} · {event.venueName}
          </p>
        </div>
      </header>
      <ProgramView
        days={days.map((date) => festivalDay(date, locale))}
        initialDay={pickDay(days, typeof day === "string" ? day : undefined, clock.date)}
        items={items}
        now={clock}
        action={
          // Same rule as the festival card on Home: nothing to plan once it has ended
          eventStatus(event, clock.date).kind !== "ended" && (
            <Link
              href={`/events/${event.slug}/plan`}
              className="group on-dark flex h-14 items-center justify-between rounded-pill bg-festival pr-2 pl-5.5 text-on-dark transition-transform duration-150 ease-out motion-safe:active:scale-[0.98]"
            >
              <span className="text-card-title">{t.event.planVisit}</span>
              <span className="flex size-10.5 items-center justify-center rounded-pill bg-card text-ink transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-1">
                <ArrowIcon />
              </span>
            </Link>
          )
        }
      />
    </>
  );
}
