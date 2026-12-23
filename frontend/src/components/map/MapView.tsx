import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapPoint } from "../../types/post";

const BAKU: L.LatLngTuple = [40.4093, 49.8671];
/** Saved points are rounded to about 100 meters, so a post is shown as an area and not as a spot. */
const AREA_RADIUS_METERS = 250;

export interface MapMarker extends MapPoint {
  id: string;
  title: string;
  color: string;
  count: number;
}

interface MapViewProps {
  label: string;
  /** Shown as an approximate area. */
  area?: MapPoint | null;
  markers?: MapMarker[];
  onPick?: (point: MapPoint) => void;
  onSelect?: (markerId: string) => void;
  className?: string;
}

/** Use it through LazyMap, so that Leaflet loads only on pages that show a map. */
export default function MapView({ label, area, markers, onPick, onSelect, className = "h-72" }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>(null);
  const callbacks = useRef({ onPick, onSelect });

  useEffect(() => {
    callbacks.current = { onPick, onSelect };
  });

  useEffect(() => {
    // The page must stay easy to scroll past the map.
    const map = L.map(containerRef.current!, { scrollWheelZoom: false }).setView(BAKU, 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.attributionControl.setPrefix(false);
    map.on("click", (event) => {
      const { lat, lng } = event.latlng.wrap();
      callbacks.current.onPick?.({ latitude: lat, longitude: lng });
    });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const latitude = area?.latitude;
  const longitude = area?.longitude;
  const isPicking = Boolean(onPick);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || latitude === undefined || longitude === undefined) return;

    const color = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#b3401f";
    const circle = L.circle([latitude, longitude], {
      radius: AREA_RADIUS_METERS, color, weight: 2, fillOpacity: 0.2, interactive: false,
    }).addTo(map);
    // While picking, moving the map under the pointer would be confusing.
    if (!isPicking || !map.getBounds().contains([latitude, longitude])) {
      map.setView([latitude, longitude], 14, { animate: false });
    }

    return () => {
      circle.remove();
    };
  }, [latitude, longitude, isPicking]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !markers?.length) return;

    const layer = L.layerGroup(
      markers.map((marker) => {
        const pin = L.marker([marker.latitude, marker.longitude], {
          title: marker.title,
          icon: L.divIcon({
            className: "map-pin",
            iconSize: [30, 30],
            html: marker.count > 1 ? String(marker.count) : "",
          }),
        });
        pin.on("add", () => {
          const element = pin.getElement()!;
          element.style.backgroundColor = marker.color;
          element.setAttribute("aria-label", marker.title);
        });
        return pin.on("click", () => callbacks.current.onSelect?.(marker.id));
      })
    ).addTo(map);
    map.fitBounds(L.latLngBounds(markers.map((marker) => [marker.latitude, marker.longitude])), {
      padding: [40, 40], maxZoom: 14, animate: false,
    });

    return () => {
      layer.remove();
    };
  }, [markers]);

  return (
    <section
      aria-label={label}
      className={`isolate overflow-hidden rounded-xl border border-[var(--border)] ${className}`}
    >
      <div ref={containerRef} className={`h-full w-full ${onPick ? "[&.leaflet-grab]:cursor-crosshair" : ""}`} />
    </section>
  );
}
