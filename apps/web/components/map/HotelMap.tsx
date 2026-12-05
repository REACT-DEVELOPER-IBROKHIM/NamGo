"use client";

import type { Atm, Hotel, RestaurantSummary, SightFeature } from "@namgo/shared";
import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { LocateIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { useMapStore } from "@/lib/map-store";
import { type SightDetails, withModels } from "@/lib/sights";
import { useUserLocation } from "@/lib/use-user-location";
import { AtmCard } from "./AtmCard";
import { AtmPin } from "./AtmPin";
import { CategoryMenu } from "./CategoryMenu";
import type { HotelBadgeKind } from "./HotelBadge";
import { HotelCard } from "./HotelCard";
import { HotelPin } from "./HotelPin";
import { MapSkeleton } from "./MapSkeleton";
import { RestaurantCard } from "./RestaurantCard";
import { RestaurantPin } from "./RestaurantPin";
import { SightCard } from "./SightCard";
import { SightPin } from "./SightPin";
import { SightPreview } from "./SightPreview";

// MapLibre needs the browser, and is too big to load with the rest of the app
const CityMap = dynamic(() => import("./CityMap").then((mod) => mod.CityMap), {
  ssr: false,
  loading: () => <MapSkeleton hasPins />,
});

type HotelMapProps = {
  hotels: Hotel[];
  /** Slugs of the hotels that carry the badge */
  badgedHotels: string[];
  badgeKind: HotelBadgeKind;
  restaurants: RestaurantSummary[] | null;
  /** Every sight with a location */
  sights: SightFeature[] | null;
  /** The same sights' descriptions, hours and fees, for the card. null when that request failed */
  sightDetails: SightDetails[] | null;
  atms: Atm[] | null;
};

export function HotelMap({
  hotels,
  badgedHotels,
  badgeKind,
  restaurants,
  sights,
  sightDetails,
  atms,
}: HotelMapProps) {
  const badgeFor = (slug: string) => (badgedHotels.includes(slug) ? badgeKind : null);
  const {
    category,
    setCategory,
    selectedId,
    select,
    isSatellite,
    toggleSatellite,
    location,
    setLocation,
  } = useMapStore();
  const [isLoaded, setIsLoaded] = useState(false);
  const onLoad = useCallback(() => setIsLoaded(true), []);
  const t = useT();
  const user = useUserLocation();
  const onUserFound = useCallback(() => setLocation("on"), [setLocation]);
  // Only the sights with a model are drawn in 3D. A new array would redraw them, so it's kept
  const landmarks = useMemo(() => withModels(sights), [sights]);
  // The 3D preview opens from the card, for the selected sight only
  const [previewId, setPreviewId] = useState<string | null>(null);
  // Changing category clears the selection, so a slug only ever means a place in the shown category
  const selectedHotel =
    category === "hotels" ? hotels.find((hotel) => hotel.slug === selectedId) : undefined;
  const selectedRestaurant =
    category === "restaurants"
      ? restaurants?.find((restaurant) => restaurant.slug === selectedId)
      : undefined;
  const selectedSight =
    category === "sights" ? sights?.find((sight) => sight.id === selectedId) : undefined;
  const selectedAtm =
    category === "atms" ? atms?.find((atm) => atm.slug === selectedId) : undefined;
  const pins = useMemo(() => {
    if (category === "sights") {
      return (sights ?? []).map((sight) => ({
        id: sight.id,
        position: sight.geometry.coordinates,
      }));
    }
    const places = { hotels, restaurants: restaurants ?? [], atms: atms ?? [] }[category];
    return places.map((place) => ({ id: place.slug, position: place.location.coordinates }));
  }, [category, hotels, restaurants, sights, atms]);
  // null means the API doesn't serve them yet. No sights means none has a 3D model in the
  // database yet, which would otherwise leave an empty map
  const comingSoon = {
    hotels: null,
    restaurants: restaurants ? null : t.map.restaurantsSoon,
    sights: sights?.length ? null : t.map.sightsSoon,
    atms: atms ? null : t.map.atmsSoon,
  };
  const message = user.error ? t.map.locationErrors[user.error] : comingSoon[category];

  return (
    // isolate keeps the pins' z-index below the tab bar
    <div
      className={`fixed inset-0 isolate mx-auto max-w-app overflow-hidden ${isLoaded ? "" : "touch-none"}`}
    >
      {/* Nothing reacts until the map shows, or the pins would move over the still skeleton */}
      <div inert={!isLoaded} className="contents">
        <CityMap
          isLoaded={isLoaded}
          onLoad={onLoad}
          pins={pins}
          selectedId={selectedId}
          onSelect={select}
          isSatellite={isSatellite}
          userPosition={user.position}
          isFindingUser={location === "finding"}
          onUserFound={onUserFound}
          landmarks={category === "sights" ? landmarks : null}
          renderPin={(id, detail) => {
            const isSelected = id === selectedId;
            if (category === "sights") {
              const sight = sights?.find((feature) => feature.id === id);
              return sight && <SightPin sight={sight} detail={detail} isSelected={isSelected} />;
            }
            if (category === "atms") {
              const atm = atms?.find(({ slug }) => slug === id);
              return atm && <AtmPin atm={atm} detail={detail} isSelected={isSelected} />;
            }
            if (category === "restaurants") {
              const restaurant = restaurants?.find(({ slug }) => slug === id);
              return (
                restaurant && (
                  <RestaurantPin restaurant={restaurant} detail={detail} isSelected={isSelected} />
                )
              );
            }
            const hotel = hotels.find(({ slug }) => slug === id);
            return (
              hotel && (
                <HotelPin
                  hotel={hotel}
                  badge={badgeFor(hotel.slug)}
                  detail={detail}
                  isSelected={isSelected}
                />
              )
            );
          }}
        />
        <h1 className="sr-only">{t.map.title}</h1>
        <CategoryMenu category={category} onChange={setCategory} />
        <button
          type="button"
          aria-pressed={isSatellite}
          onClick={toggleSatellite}
          className={`absolute top-4 right-4 cursor-pointer rounded-pill px-4 py-2.5 text-button-md shadow-md ${
            isSatellite ? "bg-festival text-on-dark" : "bg-card"
          }`}
        >
          {t.map.satellite}
        </button>
        <button
          type="button"
          aria-label={t.map.locate}
          aria-busy={location === "finding"}
          onClick={() => {
            // The details panel would cover the user's position
            select(null);
            setLocation("finding");
          }}
          className="absolute top-18 right-4 grid size-11 cursor-pointer place-items-center rounded-full bg-card shadow-md"
        >
          <LocateIcon
            className={location === "finding" ? "motion-safe:animate-pulse" : undefined}
          />
        </button>
        <output className="pointer-events-none absolute inset-x-4 top-1/2 text-center">
          {message && (
            <span className="inline-block rounded-pill bg-card px-4 py-2.5 text-button-md shadow-md">
              {message}
            </span>
          )}
        </output>
        {(selectedHotel || selectedRestaurant || selectedSight || selectedAtm) && (
          <div className="absolute inset-x-4 bottom-[calc(max(20px,env(safe-area-inset-bottom))+80px)]">
            {selectedHotel && (
              <HotelCard
                key={selectedHotel.slug}
                hotel={selectedHotel}
                badge={badgeFor(selectedHotel.slug)}
                onClose={() => select(null)}
              />
            )}
            {selectedRestaurant && (
              <RestaurantCard
                key={selectedRestaurant.slug}
                restaurant={selectedRestaurant}
                onClose={() => select(null)}
              />
            )}
            {selectedSight && (
              <SightCard
                key={selectedSight.id}
                sight={selectedSight}
                details={sightDetails?.find(({ slug }) => slug === selectedSight.id)}
                onClose={() => select(null)}
                onView3d={
                  selectedSight.properties.model3d
                    ? () => setPreviewId(selectedSight.id)
                    : undefined
                }
              />
            )}
            {selectedAtm && (
              <AtmCard key={selectedAtm.slug} atm={selectedAtm} onClose={() => select(null)} />
            )}
          </div>
        )}
        {/* Closing the preview goes back to the card */}
        {selectedSight && previewId === selectedSight.id && (
          <SightPreview
            key={selectedSight.id}
            sight={selectedSight}
            onClose={() => setPreviewId(null)}
          />
        )}
      </div>
    </div>
  );
}
