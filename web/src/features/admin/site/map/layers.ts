import type { LocationView, SiteView } from "@isg/api-client";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";

import { addSites, BRAND_RED } from "@/features/map/base-map";

import { hasHole, type Polygon } from "../outline";

export const AREAS = "areas-fill";

export type MapContent = {
  site: SiteView | undefined;
  /** Parents before their children, so a room is drawn over its building. */
  locations: readonly LocationView[];
  /** The record being edited; its saved shape is hidden, the drawing tool shows the new one. */
  edited: { id: string | undefined; polygons: readonly Polygon[] } | null;
  dark: boolean;
};

type Collection = Extract<Parameters<GeoJSONSource["setData"]>[0], { type: "FeatureCollection" }>;

function areas({ locations, edited }: MapContent): Collection {
  const saved = locations.filter((l) => l.area?.coordinates && l.id !== edited?.id);
  const features = saved.map((l) => ({
    type: "Feature" as const,
    properties: { id: l.id, name: l.name ?? "", edited: false },
    geometry: { type: "Polygon" as const, coordinates: l.area!.coordinates! },
  }));
  // The drawing tool cannot show a shape with a hole, so it stays visible here.
  const fixed = (edited?.polygons ?? []).filter(hasHole).map((coordinates) => ({
    type: "Feature" as const,
    properties: { id: "", name: "", edited: true },
    geometry: { type: "Polygon" as const, coordinates },
  }));
  return { type: "FeatureCollection", features: [...features, ...fixed] };
}

/** Adds or refreshes the saved shapes. A style change drops them, so it runs again after one. */
export function drawContent(map: MapLibreMap, content: MapContent) {
  const { site, edited, dark } = content;
  addSites(map, site && site.id !== edited?.id ? [site] : []);
  const source = map.getSource<GeoJSONSource>("areas");
  if (source) {
    source.setData(areas(content));
    return;
  }
  map.addSource("areas", { type: "geojson", data: areas(content) });
  map.addLayer({
    id: AREAS,
    type: "fill",
    source: "areas",
    paint: {
      "fill-color": ["case", ["get", "edited"], BRAND_RED, "#64748b"],
      "fill-opacity": 0.14,
    },
  });
  map.addLayer({
    id: "areas-line",
    type: "line",
    source: "areas",
    paint: {
      "line-color": ["case", ["get", "edited"], BRAND_RED, "#64748b"],
      "line-width": ["case", ["get", "edited"], 3, 1.5],
    },
  });
  map.addLayer({
    id: "areas-label",
    type: "symbol",
    source: "areas",
    minzoom: 16,
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 12,
    },
    paint: {
      "text-color": dark ? "#e2e8f0" : "#334155",
      "text-halo-color": dark ? "#0f172a" : "#ffffff",
      "text-halo-width": 1.2,
    },
  });
}
