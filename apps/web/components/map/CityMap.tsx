"use client";

import type { SightFeature } from "@namgo/shared";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  LngLat,
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  type RasterSourceSpecification,
  setWorkerUrl,
} from "maplibre-gl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapSkeleton } from "./MapSkeleton";
import { layoutPins, type PinDetail } from "./pin-layout";
import { UserPin } from "./UserPin";

// With landmarks-3d.ts, the only file that knows the map provider. Free OpenStreetMap tiles that need no API key
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

const SATELLITE: RasterSourceSpecification = {
  type: "raster",
  tiles: [
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  ],
  tileSize: 256,
  // There are no photos of Namangan past this zoom
  maxzoom: 18,
};

// The spot that fits the most hotels on a phone screen at this zoom
const START = { center: [71.648, 41.008] as [number, number], zoom: 13 };

// 3D models show from this zoom, with the map tilted so their sides can be seen
const MODEL_ZOOM = 15;
const TILT = 55;
// Models are real size, so a sight opens close enough to see its building
const SIGHT_ZOOM = 17;
// Metres from the start point that count as the city
const CITY_RADIUS = 10_000;

/** Pixels a sight's pin rises to sit just above its building rather than on it */
const pinLift = (zoom: number) =>
  zoom < MODEL_ZOOM ? 0 : Math.min(100, 16 + 10 * 2 ** (zoom - MODEL_ZOOM));

// The bundler moves MapLibre's files, so it can't find its own worker
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

export type MapPin = {
  id: string;
  /** [lng, lat] */
  position: [number, number];
};

type CityMapProps = {
  isLoaded: boolean;
  onLoad: () => void;
  pins: MapPin[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  isSatellite: boolean;
  /** [lng, lat] */
  userPosition: [number, number] | null;
  /** Moves the map to the user once their position is known */
  isFindingUser: boolean;
  onUserFound: () => void;
  renderPin: (id: string, detail: PinDetail) => ReactNode;
  /** Sights whose 3D models to draw. null draws none and keeps the map flat */
  landmarks?: SightFeature[] | null;
};

export function CityMap({
  isLoaded,
  onLoad,
  pins,
  selectedId,
  onSelect,
  isSatellite,
  userPosition,
  isFindingUser,
  onUserFound,
  renderPin,
  landmarks = null,
}: CityMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const wasDragged = useRef(false);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [details, setDetails] = useState<PinDetail[]>([]);

  useEffect(() => {
    if (!container.current) return;
    const map = new MapLibreMap({
      container: container.current,
      style: STYLE_URL,
      ...START,
      minZoom: 9,
      maxZoom: 18,
      // Rotates but stays flat
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
    });
    map.on("style.load", () => {
      map.addSource("satellite", SATELLITE);
      const labels = map.getStyle().layers.filter((layer) => layer.type === "symbol");
      // A strong outline keeps the names readable on the photos too
      for (const { id } of labels) {
        map.setPaintProperty(id, "text-halo-color", "#ffffff");
        map.setPaintProperty(id, "text-halo-width", 2);
        map.setPaintProperty(id, "text-halo-blur", 0);
      }
      map.addLayer(
        {
          id: "satellite",
          type: "raster",
          source: "satellite",
          layout: { visibility: "none" },
        },
        labels[0]?.id,
      );
    });
    map.on("load", onLoad);
    map.on("error", ({ error }) => {
      console.error(error);
      // Without its style the map never loads, but the hotels should still open
      if (!map.getLayer("satellite")) onLoad();
    });
    map.on("mousedown", () => {
      wasDragged.current = false;
    });
    map.on("dragstart", () => {
      wasDragged.current = true;
    });
    setMap(map);
    return () => map.remove();
  }, [onLoad]);

  useEffect(() => {
    if (!map) return;
    const clear = () => onSelect(null);
    map.on("click", clear);
    return () => {
      map.off("click", clear);
    };
  }, [map, onSelect]);

  useEffect(() => {
    if (!map) return;
    const update = () => {
      map.setLayoutProperty("satellite", "visibility", isSatellite ? "visible" : "none");
    };
    if (map.getLayer("satellite")) update();
    else map.on("style.load", update);
    return () => {
      map.off("style.load", update);
    };
  }, [map, isSatellite]);

  // Panning doesn't change which pins overlap, so only zooming and rotating need a new layout
  useEffect(() => {
    if (!map) return;
    const update = () => {
      const points = pins.map((pin) => map.project(pin.position));
      const next = layoutPins(points, map.getZoom());
      setDetails((current) => (current.join() === next.join() ? current : next));
    };
    update();
    map.on("zoom", update);
    map.on("rotate", update);
    return () => {
      map.off("zoom", update);
      map.off("rotate", update);
    };
  }, [map, pins]);

  // three.js and the models load only once sights are shown
  useEffect(() => {
    if (!map || !isLoaded || !landmarks?.length) return;
    let layer: { remove: () => void } | undefined;
    let isCurrent = true;
    import("./landmarks-3d").then(({ addLandmarks3D }) => {
      if (isCurrent) layer = addLandmarks3D({ map, features: landmarks, minZoom: MODEL_ZOOM });
    }, console.error);
    return () => {
      isCurrent = false;
      layer?.remove();
    };
  }, [map, isLoaded, landmarks]);

  // With models on the map, it tilts when zoomed in close enough to see them, and can be tilted
  // by two fingers. Everywhere else it stays flat
  // Read when sights first show, without showing them again each time the language changes
  const latestLandmarks = useRef(landmarks);
  useEffect(() => {
    latestLandmarks.current = landmarks;
  });

  const is3d = landmarks !== null;
  useEffect(() => {
    if (!map || !is3d) return;
    let isRemoved = false;
    const onRemove = () => {
      isRemoved = true;
    };
    const tilt = () => {
      const isClose = map.getZoom() >= MODEL_ZOOM;
      if (isClose && map.getPitch() < 1) map.easeTo({ pitch: TILT });
      if (!isClose && map.getPitch() > 0) map.easeTo({ pitch: 0 });
    };
    // A CSS variable, so zooming moves the pins without rendering React
    const lift = () => {
      container.current?.style.setProperty("--pin-lift", `${-pinLift(map.getZoom())}px`);
    };
    map.once("remove", onRemove);
    map.touchPitch.enable();
    map.on("zoomend", tilt);
    map.on("zoom", lift);
    lift();

    // The sights lie outside the hotels' part of town, so the map moves to show the city's.
    // Places far out, such as Akhsikent, would zoom the map out until the city's pins overlap
    const city = LngLat.convert(START.center);
    const [first, ...rest] = (latestLandmarks.current ?? [])
      .map(({ geometry }) => geometry.coordinates)
      .filter((point) => city.distanceTo(LngLat.convert(point)) < CITY_RADIUS);
    if (first) {
      const bounds = rest.reduce((all, point) => all.extend(point), new LngLatBounds(first, first));
      // Names sit to the right of their pins
      const padding = { top: 100, bottom: 130, left: 40, right: 180 };
      map.fitBounds(bounds, { padding, maxZoom: 14, pitch: 0, maxDuration: 1500 });
    } else {
      tilt();
    }

    return () => {
      // Unmounting removes the map before this runs
      if (isRemoved) return;
      map.off("remove", onRemove);
      map.off("zoomend", tilt);
      map.off("zoom", lift);
      container.current?.style.removeProperty("--pin-lift");
      map.touchPitch.disable();
      map.easeTo({ pitch: 0 });
    };
  }, [map, is3d]);

  useEffect(() => {
    const pin = pins.find(({ id }) => id === selectedId);
    if (!map || !pin) return;
    map.flyTo({
      center: pin.position,
      zoom: Math.max(map.getZoom(), is3d ? SIGHT_ZOOM : 15),
      ...(is3d && { pitch: TILT }),
      // Moves the pin up, clear of the details panel
      offset: [0, -0.2 * map.getContainer().clientHeight],
      maxDuration: 1500,
    });
  }, [map, pins, selectedId, is3d]);

  useEffect(() => {
    if (!map || !userPosition || !isFindingUser) return;
    map.flyTo({ center: userPosition, zoom: Math.max(map.getZoom(), 15), maxDuration: 1500 });
    onUserFound();
  }, [map, userPosition, isFindingUser, onUserFound]);

  return (
    <>
      <MapSkeleton isAnimated={!isLoaded} />
      {/*
        isolate keeps pins below the details panel.
        The map fades in over the skeleton through a data attribute, because MapLibre adds its own classes here
      */}
      <div
        ref={container}
        data-loaded={isLoaded || undefined}
        className="isolate size-full [&_canvas]:opacity-0 [&_canvas]:transition-opacity [&_canvas]:duration-500 data-loaded:[&_canvas]:opacity-100"
      />
      {/* The map data is free as long as it is credited. This sits in the gap under the tab bar */}
      <p className="absolute inset-x-0 bottom-[calc(max(20px,env(safe-area-inset-bottom))-16px)] text-center text-[9px] leading-3 whitespace-nowrap text-ink [text-shadow:0_0_2px_white,0_0_2px_white,0_0_3px_white,0_0_4px_white]">
        {isSatellite && "Powered by Esri, Maxar, Earthstar Geographics "}
        <a href="https://openmaptiles.org">© OpenMapTiles</a>{" "}
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>
      </p>
      {map && userPosition && (
        <MapMarker map={map} position={userPosition}>
          <UserPin />
        </MapMarker>
      )}
      {map &&
        pins.map((pin, i) => (
          <MapMarker
            key={pin.id}
            map={map}
            position={pin.position}
            isSelected={pin.id === selectedId}
          >
            <button
              type="button"
              aria-pressed={pin.id === selectedId}
              className="block cursor-pointer rounded-full font-sans"
              onClick={(event) => {
                // Otherwise the map also sees the click and clears the selection
                event.stopPropagation();
                // A drag that starts on a pin ends with a click on it. Keyboard clicks have detail 0
                if (wasDragged.current && event.detail > 0) return;
                onSelect(pin.id);
              }}
            >
              {renderPin(pin.id, details[i] ?? "icon")}
            </button>
          </MapMarker>
        ))}
    </>
  );
}

type MapMarkerProps = {
  map: MapLibreMap;
  position: [number, number];
  isSelected?: boolean;
  children: ReactNode;
};

function MapMarker({ map, position, isSelected = false, children }: MapMarkerProps) {
  const [marker] = useState(
    () => new Marker({ element: document.createElement("div"), anchor: "center" }),
  );

  // Moves the marker in place, because adding it again would restart its animations
  useEffect(() => {
    marker.setLngLat(position);
  }, [marker, position]);

  useEffect(() => {
    marker.addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, marker]);

  useEffect(() => {
    marker.getElement().style.zIndex = isSelected ? "1" : "";
  }, [marker, isSelected]);

  return createPortal(children, marker.getElement());
}
