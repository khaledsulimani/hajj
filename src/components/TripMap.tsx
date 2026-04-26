"use client";

import { useEffect, useRef } from "react";

interface TripMapProps {
  startLat: number;
  startLng: number;
  arrivalLat?: number | null;
  arrivalLng?: number | null;
}

export default function TripMap({ startLat, startLng, arrivalLat, arrivalLng }: TripMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);

  useEffect(() => {
    // cancelled flag prevents the async import callback from running
    // if the Strict Mode cleanup fires before the import resolves
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current) return;

      // Fix default icon path (Leaflet webpack issue)
      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current!).setView([startLat, startLng], 14);
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);

      // Boarding marker (blue)
      const blueIcon = L.divIcon({
        html: `<div style="background:#1d6a96;width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
        className: "",
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([startLat, startLng], { icon: blueIcon })
        .addTo(map)
        .bindPopup("📍 نقطة الصعود");

      // Arrival marker (green) + polyline
      if (arrivalLat && arrivalLng) {
        const greenIcon = L.divIcon({
          html: `<div style="background:#2e7d32;width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
          className: "",
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([arrivalLat, arrivalLng], { icon: greenIcon })
          .addTo(map)
          .bindPopup("🏁 نقطة الوصول");

        L.polyline(
          [[startLat, startLng], [arrivalLat, arrivalLng]],
          { color: "#1d6a96", weight: 2, dashArray: "6 4" }
        ).addTo(map);

        map.fitBounds([[startLat, startLng], [arrivalLat, arrivalLng]], {
          padding: [30, 30],
        });
      }
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        (mapRef.current as { remove: () => void }).remove();
        mapRef.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-before-interactive-script-component */}
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />
      <div
        ref={containerRef}
        className="w-full h-64 rounded-2xl overflow-hidden border border-gray-200"
        aria-label="خريطة الرحلة"
      />
    </>
  );
}
