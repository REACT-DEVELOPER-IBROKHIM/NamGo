"use client";

import type { Hotel, RestaurantSummary, SightFeature } from "@namgo/shared";
import dynamic from "next/dynamic";
import { type ComponentType, type SVGProps, useCallback, useMemo, useState } from "react";
import { BedIcon, LandmarkIcon, LocateIcon, RestaurantIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { type MapCategory, useMapStore } from "@/lib/map-store";
import { useUserLocation } from "@/lib/use-user-location";
import { HotelCard } from "./HotelCard";
import { HotelPin } from "./HotelPin";
import { MapSkeleton } from "./MapSkeleton";
import { RestaurantCard } from "./RestaurantCard";
import { RestaurantPin } from "./RestaurantPin";
import { SightPin } from "./SightPin";
import { SightPreview } from "./SightPreview";

// MapLibre needs the browser, and is too big to load with the rest of the app
const CityMap = dynamic(() => import("./CityMap").then((mod) => mod.CityMap), {
  ssr: false,
  loading: () => <MapSkeleton hasPins />,
});

type Category = { id: MapCategory; Icon: ComponentType<SVGProps<SVGSVGElement>> };

const CATEGORIES: Category[] = [
  { id: "hotels", Icon: BedIcon },
  { id: "restaurants", Icon: RestaurantIcon },
  { id: "sights", Icon: LandmarkIcon },
];

type HotelMapProps = {
  hotels: Hotel[];
  restaurants: RestaurantSummary[] | null;
  /** Sights with a 3D model */
  sights: SightFeature[] | null;
};

export function HotelMap({ hotels, restaurants, sights }: HotelMapProps) {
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
  // Changing category clears the selection, so a slug only ever means a place in the shown category
  const selectedHotel =
    category === "hotels" ? hotels.find((hotel) => hotel.slug === selectedId) : undefined;
  const selectedRestaurant =
    category === "restaurants"
      ? restaurants?.find((restaurant) => restaurant.slug === selectedId)
      : undefined;
  const selectedSight =
    category === "sights" ? sights?.find((sight) => sight.id === selectedId) : undefined;
  const pins = useMemo(() => {
    if (category === "sights") {
      return (sights ?? []).map((sight) => ({
        id: sight.id,
        position: sight.geometry.coordinates,
      }));
    }
    const places = { hotels, restaurants: restaurants ?? [] }[category];
    return places.map((place) => ({ id: place.slug, position: place.location.coordinates }));
  }, [category, hotels, restaurants, sights]);
  // null means the API doesn't serve them yet
  const comingSoon = {
    hotels: null,
    restaurants: restaurants ? null : t.map.restaurantsSoon,
    sights: sights ? null : t.map.sightsSoon,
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
          landmarks={category === "sights" ? sights : null}
          renderPin={(id, detail) => {
            const isSelected = id === selectedId;
            if (category === "sights") {
              const sight = sights?.find((feature) => feature.id === id);
              return sight && <SightPin sight={sight} detail={detail} isSelected={isSelected} />;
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
            return hotel && <HotelPin hotel={hotel} detail={detail} isSelected={isSelected} />;
          }}
        />
        <h1 className="sr-only">{t.map.title}</h1>
        <div className="absolute top-4 left-4 flex gap-2">
          {CATEGORIES.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={t.map[id]}
              aria-pressed={id === category}
              onClick={() => setCategory(id)}
              className={`grid size-11 cursor-pointer place-items-center rounded-full border-2 border-card shadow-md ${
                id === category ? "bg-festival text-on-dark" : "bg-card"
              }`}
            >
              <Icon width={20} height={20} />
            </button>
          ))}
        </div>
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
        {(selectedHotel || selectedRestaurant) && (
          <div className="absolute inset-x-4 bottom-[calc(max(20px,env(safe-area-inset-bottom))+80px)]">
            {selectedHotel && (
              <HotelCard
                key={selectedHotel.slug}
                hotel={selectedHotel}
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
          </div>
        )}
        {selectedSight && (
          <SightPreview key={selectedSight.id} sight={selectedSight} onClose={() => select(null)} />
        )}
      </div>
    </div>
  );
}
