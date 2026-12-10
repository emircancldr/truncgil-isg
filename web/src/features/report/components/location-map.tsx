"use client";

import type { CatalogSite } from "@isg/api-client";
import {
  type GeoJSONSource,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type MapMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import type { LngLat } from "../geo";

/**
 * OpenFreeMap vector styles: free, no key, and allowed in production. Another style (satellite
 * imagery of the plant, a company tile server) can be set with NEXT_PUBLIC_MAP_STYLE_LIGHT/DARK.
 */
const STYLES = {
  light: process.env.NEXT_PUBLIC_MAP_STYLE_LIGHT ?? "https://tiles.openfreemap.org/styles/positron",
  dark: process.env.NEXT_PUBLIC_MAP_STYLE_DARK ?? "https://tiles.openfreemap.org/styles/dark",
};
// Served from public/ (scripts/copy-maplibre-worker.mjs): the bundler cannot ship the worker.
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const FALLBACK_CENTER: LngLat = [35.2, 39.0]; // Turkey, when no site is drawn
const BRAND_RED = "#e31e24";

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

function addSites(map: MapLibreMap, sites: readonly CatalogSite[]) {
  const data: Parameters<GeoJSONSource["setData"]>[0] = {
    type: "FeatureCollection",
    features: sites
      .filter((s) => s.boundary?.coordinates)
      .map((s) => ({
        type: "Feature" as const,
        properties: { name: s.name ?? "" },
        geometry: { type: "MultiPolygon" as const, coordinates: s.boundary!.coordinates! },
      })),
  };
  const source = map.getSource<GeoJSONSource>("sites");
  if (source) {
    source.setData(data);
    return;
  }
  map.addSource("sites", { type: "geojson", data });
  map.addLayer({
    id: "sites-fill",
    type: "fill",
    source: "sites",
    paint: { "fill-color": BRAND_RED, "fill-opacity": 0.07 },
  });
  map.addLayer({
    id: "sites-line",
    type: "line",
    source: "sites",
    paint: { "line-color": BRAND_RED, "line-width": 2.5, "line-dasharray": [2, 1.2] },
  });
}

export default function LocationMap({
  sites,
  position,
  initialCenter,
  onChange,
  onTilesFailed,
  label,
  readOnly = false,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const callbacks = useRef({ onChange, onTilesFailed });
  const sitesRef = useRef(sites);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    callbacks.current = { onChange, onTilesFailed };
    sitesRef.current = sites;
  });

  useEffect(() => {
    if (!container.current) {
      return;
    }
    const center = position ?? initialCenter ?? FALLBACK_CENTER;
    const map = new MapLibreMap({
      container: container.current,
      style: STYLES[theme],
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
    marker.on("dragend", () => {
      const { lng, lat } = marker.getLngLat();
      callbacks.current.onChange?.([lng, lat]);
    });
    if (!readOnly) {
      map.on("click", (event: MapMouseEvent) => {
        marker.setLngLat(event.lngLat);
        callbacks.current.onChange?.([event.lngLat.lng, event.lngLat.lat]);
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
    mapRef.current?.setStyle(STYLES[theme]);
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) {
      addSites(map, sites);
    }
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
