import type { CatalogSite } from "@isg/api-client";
import { type GeoJSONSource, type Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";

import type { LngLat } from "@/features/report/geo";

/**
 * OpenFreeMap vector styles: free, no key, and allowed in production. Another style (satellite
 * imagery of the plant, a company tile server) can be set with NEXT_PUBLIC_MAP_STYLE_LIGHT/DARK.
 */
export const MAP_STYLES = {
  light: process.env.NEXT_PUBLIC_MAP_STYLE_LIGHT ?? "https://tiles.openfreemap.org/styles/positron",
  dark: process.env.NEXT_PUBLIC_MAP_STYLE_DARK ?? "https://tiles.openfreemap.org/styles/dark",
};
// Served from public/ (scripts/copy-maplibre-worker.mjs): the bundler cannot ship the worker.
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

export const FALLBACK_CENTER: LngLat = [35.2, 39.0]; // Turkey, when no site is drawn
export const BRAND_RED = "#e31e24";

/** Draws the site boundaries as a dashed red outline; called again after every style change. */
export function addSites(map: MapLibreMap, sites: readonly CatalogSite[]) {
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
