"use client";

import { useEffect } from "react";
import { useTripStore } from "@/lib/trip/store";

/** Reads the saved trip once the page is on the phone; renders nothing */
export function TripHydrator() {
  useEffect(() => {
    void useTripStore.persist.rehydrate();
  }, []);
  return null;
}
