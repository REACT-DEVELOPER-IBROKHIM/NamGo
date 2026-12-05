import { notFound } from "next/navigation";
import { AgendaView } from "@/components/agenda/AgendaView";
import { BackLink } from "@/components/BackLink";
import { getAgenda, getEvents } from "@/lib/api";
import { today } from "@/lib/clock";
import { formatDateRange, formatDay, formatWeekday } from "@/lib/format";
import { getLocale, getT, titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.agenda.eyebrow);

export default async function AgendaPage({ params }: PageProps<"/events/[id]/agenda">) {
  const { id } = await params;
  const [events, agenda, t, locale] = await Promise.all([
    getEvents(),
    getAgenda(id),
    getT(),
    getLocale(),
  ]);
  const event = events.find((e) => e.slug === id);
  if (!event) notFound();

  const now = today();
  // Opens on today, or the next day with a program; after the festival, on its last day
  const upcoming = agenda.findIndex((day) => day.date >= now);
  const initial = upcoming === -1 ? agenda.length - 1 : upcoming;

  return (
    <>
      <header className="px-5 pt-5 pb-5">
        <BackLink href="/" />
        <p className="mt-5 text-eyebrow uppercase text-coral-text">{t.agenda.eyebrow}</p>
        <h1 className="mt-1.5 font-display text-heading-1">{event.title}</h1>
        <p className="mt-1.5 text-meta text-ink-muted">
          {formatDateRange(event.startDate, event.endDate, locale)} · {event.venueName}
        </p>
      </header>
      {agenda.length > 0 ? (
        <AgendaView
          days={agenda}
          labels={agenda.map(({ date }) => ({
            top: date === now ? t.agenda.today : formatWeekday(date, locale),
            date: formatDay(date, locale),
          }))}
          initial={initial}
        />
      ) : (
        <p className="px-5 text-body-lg text-ink-body">{t.agenda.empty}</p>
      )}
    </>
  );
}
