"use client";

import type { Hotel } from "@namgo/shared";
import dynamic from "next/dynamic";
import { type ComponentType, type SVGProps, useCallback, useMemo, useState } from "react";
import { BedIcon, LocateIcon, RestaurantIcon } from "@/components/icons";
import { useT } from "@/lib/i18n/client";
import { type MapCategory, useMapStore } from "@/lib/map-store";
import { useUserLocation } from "@/lib/use-user-location";
import { HotelCard } from "./HotelCard";
import { HotelPin } from "./HotelPin";
import { MapSkeleton } from "./MapSkeleton";

// MapLibre needs the browser, and is too big to load with the rest of the app
const CityMap = dynamic(() => import("./CityMap").then((mod) => mod.CityMap), {
  ssr: false,
  loading: () => <MapSkeleton hasPins />,
});

type Category = { id: MapCategory; Icon: ComponentType<SVGProps<SVGSVGElement>> };

const CATEGORIES: Category[] = [
  { id: "hotels", Icon: BedIcon },
  { id: "restaurants", Icon: RestaurantIcon },
];

export function HotelMap({ hotels }: { hotels: Hotel[] }) {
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
  const selected = hotels.find((hotel) => hotel.slug === selectedId);
  const pins = useMemo(
    () =>
      category === "hotels"
        ? hotels.map((hotel) => ({ id: hotel.slug, position: hotel.location.coordinates }))
        : [],
    [category, hotels],
  );
  const message = user.error
    ? t.map.locationErrors[user.error]
    : category === "restaurants" && t.map.restaurantsSoon;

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
          renderPin={(id, detail) => {
            const hotel = hotels.find(({ slug }) => slug === id);
            return (
              hotel && <HotelPin hotel={hotel} detail={detail} isSelected={id === selectedId} />
            );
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
        {selected && (
          <div className="absolute inset-x-4 bottom-[calc(max(20px,env(safe-area-inset-bottom))+80px)]">
            <HotelCard key={selected.slug} hotel={selected} onClose={() => select(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
