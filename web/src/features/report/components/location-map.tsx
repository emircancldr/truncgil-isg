"use client";

import type { CatalogSite } from "@isg/api-client";
import { type LngLat, sitesBounds } from "@isg/api-client/report";
import { Map as MapLibreMap, Marker, NavigationControl, type MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import { addSites, FALLBACK_CENTER, MAP_STYLES } from "@/features/map/base-map";

type Props = {
  sites: readonly CatalogSite[];
  position: LngLat | null;
  /** Where to open when there is no pin yet. */
  initialCenter?: LngLat;
  onChange?: (position: LngLat) => void;
  /** Show the pin only: no dragging, no tapping to move it. */
  readOnly?: boolean;
  /** Tiles failed to load (offline): the form still works with GPS. */
  onTilesFailed?: () => void;
  /** Where the pin may go; a drop or tap elsewhere is undone and reported. Default: anywhere. */
  isAllowed?: (position: LngLat) => boolean;
  onRejected?: () => void;
  label: string;
};

/** MapLibre positions the outer element with a transform; the drop animation runs inside it. */
function pinElement(): HTMLElement {
  const el = document.createElement("div");
  el.innerHTML = `
    <div class="isg-pin">
      <span class="isg-pin-pulse"></span>
      <svg viewBox="0 0 32 42" width="34" height="44" aria-hidden="true">
        <defs><linearGradient id="isg-pin-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#e31e24"/><stop offset="1" stop-color="#e84f28"/>
        </linearGradient></defs>
        <path d="M16 41C16 41 30 26.5 30 15.5A14 14 0 1 0 2 15.5C2 26.5 16 41 16 41Z" fill="url(#isg-pin-g)" stroke="white" stroke-width="2"/>
        <circle cx="16" cy="15.5" r="5.5" fill="white"/>
      </svg>
    </div>`;
  return el;
}

/** Plays the drop animation again, so a pin placed by GPS or a QR label lands visibly. */
function dropAgain(element: HTMLElement) {
  const pin = element.querySelector<HTMLElement>(".isg-pin");
  if (!pin) {
    return;
  }
  pin.style.animation = "none";
  void pin.offsetWidth; // restart: the browser must see the animation removed first
  pin.style.animation = "";
}

export default function LocationMap({
  sites,
  position,
  initialCenter,
  onChange,
  onTilesFailed,
  isAllowed,
  onRejected,
  label,
  readOnly = false,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const callbacks = useRef({ onChange, onTilesFailed, isAllowed, onRejected });
  const sitesRef = useRef(sites);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    callbacks.current = { onChange, onTilesFailed, isAllowed, onRejected };
    sitesRef.current = sites;
  });

  useEffect(() => {
    if (!container.current) {
      return;
    }
    const center = position ?? initialCenter ?? FALLBACK_CENTER;
    const map = new MapLibreMap({
      container: container.current,
      style: MAP_STYLES[theme],
      center,
      zoom: position || initialCenter ? 17 : 5,
      attributionControl: { compact: true },
      cooperativeGestures: false,
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    const marker = new Marker({
      element: pinElement(),
      draggable: !readOnly,
      anchor: "bottom",
    })
      .setLngLat(center)
      .addTo(map);
    const allowed = (p: LngLat) => callbacks.current.isAllowed?.(p) ?? true;
    let lastGood = marker.getLngLat();
    marker.on("dragstart", () => {
      lastGood = marker.getLngLat();
    });
    marker.on("dragend", () => {
      const { lng, lat } = marker.getLngLat();
      if (!allowed([lng, lat])) {
        marker.setLngLat(lastGood);
        callbacks.current.onRejected?.();
        return;
      }
      callbacks.current.onChange?.([lng, lat]);
    });
    if (!readOnly) {
      map.on("click", (event: MapMouseEvent) => {
        const point: LngLat = [event.lngLat.lng, event.lngLat.lat];
        if (!allowed(point)) {
          callbacks.current.onRejected?.();
          return;
        }
        marker.setLngLat(event.lngLat);
        callbacks.current.onChange?.(point);
      });
    }
    map.on("style.load", () => addSites(map, sitesRef.current));
    let reported = false;
    map.on("error", () => {
      if (!reported) {
        reported = true;
        callbacks.current.onTilesFailed?.();
      }
    });
    mapRef.current = map;
    markerRef.current = marker;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map is created once; later changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setStyle(MAP_STYLES[theme]);
  }, [theme]);

  // The view stays on the sites: no panning off to the rest of the city.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    if (map.isStyleLoaded()) {
      addSites(map, sites);
    }
    map.setMaxBounds(sitesBounds(sites) ?? undefined);
  }, [sites]);

  // A position from GPS or a QR label moves the pin and the view.
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !position) {
      return;
    }
    const { lng, lat } = marker.getLngLat();
    if (Math.abs(lng - position[0]) > 1e-9 || Math.abs(lat - position[1]) > 1e-9) {
      marker.setLngLat(position);
      map.easeTo({ center: position, zoom: Math.max(map.getZoom(), 17), duration: 700 });
      dropAgain(marker.getElement());
    }
  }, [position]);

  return (
    <div
      ref={container}
      role="application"
      aria-label={label}
      className="isg-map h-full w-full overflow-hidden rounded-[22px]"
    />
  );
}
