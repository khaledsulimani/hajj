"use client";

import { useCallback } from "react";

/** Requests GPS coordinates with a 10s timeout. Returns null on error/denial. */
export function useGPS() {
  const getLocation = useCallback(
    (): Promise<{ lat: number; lng: number } | null> => {
      if (!("geolocation" in navigator)) return Promise.resolve(null);

      return new Promise((resolve) => {
        const timeout = setTimeout(() => resolve(null), 10_000);

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(timeout);
            resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          () => {
            clearTimeout(timeout);
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      });
    },
    []
  );

  return { getLocation };
}
