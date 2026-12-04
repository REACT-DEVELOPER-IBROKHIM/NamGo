import { useEffect, useState } from "react";
import { useMapStore } from "./map-store";

/** Follows the user's position once they ask for it. Returns [lng, lat] */
export function useUserLocation() {
  const isOn = useMapStore((state) => state.location !== "off");
  const setLocation = useMapStore((state) => state.setLocation);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOn) return;
    let isFound = false;
    setError(null);
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        isFound = true;
        setPosition([coords.longitude, coords.latitude]);
      },
      ({ code, PERMISSION_DENIED }) => {
        const isBlocked = code === PERMISSION_DENIED;
        // A weak signal is fine once there is a position to show
        if (isFound && !isBlocked) return;
        setPosition(null);
        setError(
          isBlocked ? "Allow location access in your settings" : "Couldn't find your location",
        );
        setLocation("off");
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [isOn, setLocation]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(timer);
  }, [error]);

  return { position, error };
}
