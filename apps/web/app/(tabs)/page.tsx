import type { CityEvent } from "@namgo/shared";
import { EventRow } from "@/components/home/EventRow";
import { FestivalHero } from "@/components/home/FestivalHero";
import { GuideCard } from "@/components/home/GuideCard";
import { HomeHeader } from "@/components/home/HomeHeader";
import { PullToRefresh } from "@/components/home/PullToRefresh";
import { TrendingRow } from "@/components/home/TrendingRow";
import { getEvents, getTrending } from "@/lib/api";
import { today } from "@/lib/clock";
import { eventStatus } from "@/lib/event-status";
import { getLocale, getT } from "@/lib/i18n/server";

// Prefer the featured event that hasn't ended; otherwise the most recent one
function pickFeatured(events: CityEvent[], now: string) {
  const featured = events.filter((e) => e.isFeatured);
  return featured.find((e) => eventStatus(e, now).kind !== "ended") ?? featured.at(-1);
}

export default async function HomePage() {
  const [events, trending, t, locale] = await Promise.all([
    getEvents(),
    getTrending(),
    getT(),
    getLocale(),
  ]);
  const now = today();
  const hero = pickFeatured(events, now);
  const others = events.filter((e) => !e.isFeatured && eventStatus(e, now).kind !== "ended");

  return (
    <>
      {/* Solid strip under the status bar: iOS Safari tints from it instead of blurring the page there.
          Outside PullToRefresh, whose transform would pin a fixed child to itself */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-10 h-[env(safe-area-inset-top)] bg-sand"
      />
      <PullToRefresh>
        <HomeHeader />
        <div className="pt-4">
          {hero && <FestivalHero event={hero} status={eventStatus(hero, now)} />}
        </div>
        {trending.length > 0 && <TrendingRow items={trending} title={t.home.trending} />}
        <GuideCard title={t.home.guideTitle} body={t.home.guideBody} />
        {others.length > 0 && (
          <section aria-labelledby="events-title" className="px-5 pt-7.5">
            <h2 id="events-title" className="pb-3.5 font-display text-section-title">
              {t.home.alsoInCity}
            </h2>
            <ul className="flex flex-col gap-2.5">
              {others.map((event, i) => (
                <li key={event.slug}>
                  <EventRow event={event} index={i} locale={locale} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </PullToRefresh>
    </>
  );
}
