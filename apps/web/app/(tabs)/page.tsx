import type { CityEvent } from "@namgo/shared";
import { EventRow } from "@/components/home/EventRow";
import { FestivalHero } from "@/components/home/FestivalHero";
import { GuideCard } from "@/components/home/GuideCard";
import { HomeHeader } from "@/components/home/HomeHeader";
import { PullToRefresh } from "@/components/home/PullToRefresh";
import { SpotRow } from "@/components/home/SpotRow";
import { TrendingRow } from "@/components/home/TrendingRow";
import { FireIcon } from "@/components/icons";
import { getEvents, getSpots, getTrending, getTrendingPlaces } from "@/lib/api";
import { today } from "@/lib/clock";
import { dishPhoto } from "@/lib/dish-photos";
import { eventStatus } from "@/lib/event-status";
import { getLocale, getT } from "@/lib/i18n/server";
import { placePhoto } from "@/lib/place-photos";
import { yandexFor, yandexSearch } from "@/lib/yandex-maps";

// Prefer the featured event that hasn't ended; otherwise the most recent one
function pickFeatured(events: CityEvent[], now: string) {
  const featured = events.filter((e) => e.isFeatured);
  return featured.find((e) => eventStatus(e, now).kind !== "ended") ?? featured.at(-1);
}

export default async function HomePage() {
  const [events, trending, places, spots, t, locale] = await Promise.all([
    getEvents(),
    getTrending(),
    getTrendingPlaces(),
    getSpots(),
    getT(),
    getLocale(),
  ]);
  const now = today();
  const hero = pickFeatured(events, now);
  // Parts of the festival belong on its own page; this list is the rest of the city
  const others = events.filter(
    (e) => !e.isFeatured && !e.parentSlug && eventStatus(e, now).kind !== "ended",
  );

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
        {trending.length > 0 && (
          <TrendingRow
            id="trending-title"
            title={t.home.trending}
            icon={<FireIcon />}
            cards={trending.map((d) => ({
              slug: d.slug,
              label: d.label,
              title: d.dish,
              meta: d.placeName,
              photo: dishPhoto(d.slug),
              // The places on dish cards are demo names, so find real ones serving the dish
              mapUrl: yandexSearch(d.dish),
              pick: { kind: "dish" as const, slug: d.slug },
            }))}
            directions={t.hotel.directions}
          />
        )}
        {places.length > 0 && (
          <TrendingRow
            id="trending-places-title"
            title={t.home.trendingPlaces}
            cards={places.map((p) => ({
              slug: p.slug,
              label: p.label,
              title: p.name,
              meta: p.area,
              photo: placePhoto(p.slug),
              mapUrl: yandexFor(p),
            }))}
            directions={t.hotel.directions}
          />
        )}
        <GuideCard title={t.home.guideTitle} body={t.home.guideBody} />
        {(others.length > 0 || spots.length > 0) && (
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
              {spots.map((spot, i) => (
                <li key={spot.slug}>
                  <SpotRow spot={spot} index={others.length + i} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </PullToRefresh>
    </>
  );
}
