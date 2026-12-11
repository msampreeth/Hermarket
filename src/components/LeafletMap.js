"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

// Default map center: Bengaluru [lat, lng]
const BENGALURU_CENTER = [12.9716, 77.5946];

/**
 * Client-only OpenStreetMap component powered by plain Leaflet.
 * Supports both read-only display (public store page) and interactive
 * click/drag location picking (seller store form).
 */
export default function LeafletMap({
  latitude,
  longitude,
  interactive = false,
  onSelectLocation,
  popupText = "",
  heightClass = "h-64",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const leafletRef = useRef(null);
  const onSelectRef = useRef(onSelectLocation);

  // Keep the latest callback in a ref so map event listeners stay current
  useEffect(() => {
    onSelectRef.current = onSelectLocation;
  }, [onSelectLocation]);

  // Initialize Leaflet map once on the client
  useEffect(() => {
    let isCancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;

      // Dynamically import Leaflet only on the client so SSR never accesses window
      const leafletModule = await import("leaflet");
      const L = leafletModule.default || leafletModule;

      if (isCancelled || !containerRef.current) return;

      // Fix default marker icon paths using unpkg CDN
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      leafletRef.current = L;

      const hasCoords =
        latitude !== null &&
        latitude !== undefined &&
        longitude !== null &&
        longitude !== undefined &&
        !Number.isNaN(Number(latitude)) &&
        !Number.isNaN(Number(longitude));

      const initialCenter = hasCoords
        ? [Number(latitude), Number(longitude)]
        : BENGALURU_CENTER;
      const initialZoom = hasCoords ? 15 : 12;

      const map = L.map(containerRef.current).setView(
        initialCenter,
        initialZoom
      );

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      mapRef.current = map;

      // Helper to create or move the marker cleanly
      function placeMarker(lat, lng) {
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          const marker = L.marker([lat, lng], {
            draggable: interactive,
          }).addTo(map);

          if (popupText && !interactive) {
            marker.bindPopup(popupText).openPopup();
          }

          if (interactive) {
            marker.on("dragend", () => {
              const pos = marker.getLatLng();
              onSelectRef.current?.(
                Number(pos.lat.toFixed(6)),
                Number(pos.lng.toFixed(6))
              );
            });
          }

          markerRef.current = marker;
        }
      }

      if (hasCoords) {
        placeMarker(Number(latitude), Number(longitude));
      }

      if (interactive) {
        map.on("click", (event) => {
          const clickedLat = Number(event.latlng.lat.toFixed(6));
          const clickedLng = Number(event.latlng.lng.toFixed(6));
          placeMarker(clickedLat, clickedLng);
          onSelectRef.current?.(clickedLat, clickedLng);
        });
      }
    }

    initMap();

    return () => {
      isCancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // Run once on mount; external coordinate updates are synced in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker position whenever latitude/longitude props change (e.g. Clear or GPS button)
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    const hasCoords =
      latitude !== null &&
      latitude !== undefined &&
      longitude !== null &&
      longitude !== undefined &&
      !Number.isNaN(Number(latitude)) &&
      !Number.isNaN(Number(longitude));

    if (!hasCoords) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const marker = L.marker([lat, lng], {
        draggable: interactive,
      }).addTo(map);

      if (popupText && !interactive) {
        marker.bindPopup(popupText).openPopup();
      }

      if (interactive) {
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onSelectRef.current?.(
            Number(pos.lat.toFixed(6)),
            Number(pos.lng.toFixed(6))
          );
        });
      }

      markerRef.current = marker;
    }

    map.setView([lat, lng], Math.max(map.getZoom(), 14));
  }, [latitude, longitude, interactive, popupText]);

  return (
    <div
      className={`relative z-0 w-full overflow-hidden rounded-2xl border border-plum-200 bg-plum-50 ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}

