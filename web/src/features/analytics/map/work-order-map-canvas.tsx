"use client";

import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { sitesBounds } from "@isg/api-client/report";
import {
  type ExpressionSpecification,
  type GeoJSONSource,
  Map as MapLibreMap,
  type MapLayerMouseEvent,
  NavigationControl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import { addSites, BRAND_RED, FALLBACK_CENTER, MAP_STYLES } from "@/features/map/base-map";

import {
  areasGeoJson,
  boundsOf,
  HEAT_RAMP,
  type Heat,
  type MapPin,
  pinColor,
  pinRadius,
  pinsGeoJson,
} from "./map-data";

type Props = {
  sites: readonly CatalogSite[];
  areas: readonly CatalogArea[];
  pins: readonly MapPin[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Report density to draw under the pins; null hides the layer. */
  heat: Heat | null;
  label: string;
};

type Layers = Pick<Props, "sites" | "areas" | "pins" | "selectedId" | "heat">;

const NO_HEAT: Heat["geojson"] = { type: "FeatureCollection", features: [] };

const expr = (value: unknown[]) => value as ExpressionSpecification;
const selectedFilter = (id: string | null) => expr(["==", ["get", "id"], id ?? ""]);

/** Sources and layers are dropped on every style change, so this adds or refreshes all of them. */
function draw(map: MapLibreMap, { sites, areas, pins, selectedId, heat }: Layers) {
  const areaSource = map.getSource<GeoJSONSource>("areas");
  if (areaSource) {
    areaSource.setData(areasGeoJson(areas));
  } else {
    map.addSource("areas", { type: "geojson", data: areasGeoJson(areas) });
    map.addLayer({
      id: "areas-fill",
      type: "fill",
      source: "areas",
      paint: {
        "fill-color": "#64748b",
        "fill-opacity": ["case", ["==", ["get", "depth"], 1], 0.06, 0.1],
      },
    });
    map.addLayer({
      id: "areas-line",
      type: "line",
      source: "areas",
      paint: {
        "line-color": "#64748b",
        "line-width": ["case", ["==", ["get", "depth"], 1], 1.6, 0.8],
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
        "text-size": ["case", ["==", ["get", "depth"], 1], 13, 11],
      },
      paint: { "text-color": "#475569", "text-halo-color": "#ffffff", "text-halo-width": 1.2 },
    });
  }
  addSites(map, sites);

  const heatSource = map.getSource<GeoJSONSource>("heat");
  if (heatSource) {
    heatSource.setData(heat?.geojson ?? NO_HEAT);
  } else {
    map.addSource("heat", { type: "geojson", data: heat?.geojson ?? NO_HEAT });
    map.addLayer({
      id: "heat",
      type: "heatmap",
      source: "heat",
      paint: {
        "heatmap-weight": ["get", "w"],
        // Cells are about 10 m apart: the radius grows with the zoom so they blend into areas.
        "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 13, 22, 16, 50, 19, 110],
        // Most cells hold a single report (w is a fraction of the busiest cell), so the
        // intensity lifts a lone report to a visible amber and lets clusters reach the red.
        "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 13, 1.6, 18, 3],
        "heatmap-color": expr([
          "interpolate",
          ["linear"],
          ["heatmap-density"],
          ...HEAT_RAMP.flat(),
        ]),
        "heatmap-opacity": 0.8,
      },
    });
  }
  map.setLayoutProperty("heat", "visibility", heat ? "visible" : "none");

  const pinSource = map.getSource<GeoJSONSource>("pins");
  if (pinSource) {
    pinSource.setData(pinsGeoJson(pins));
  } else {
    map.addSource("pins", { type: "geojson", data: pinsGeoJson(pins) });
    map.addLayer({
      id: "pins-selected",
      type: "circle",
      source: "pins",
      filter: selectedFilter(selectedId),
      paint: {
        "circle-radius": expr(["+", pinRadius(), 7]),
        "circle-color": expr(pinColor()),
        "circle-opacity": 0.3,
      },
    });
    map.addLayer({
      id: "pins",
      type: "circle",
      source: "pins",
      paint: {
        "circle-radius": expr(pinRadius()),
        "circle-color": expr(pinColor()),
        "circle-stroke-color": ["case", ["==", ["get", "overdue"], true], BRAND_RED, "#ffffff"],
        "circle-stroke-width": ["case", ["==", ["get", "overdue"], true], 3, 2],
      },
    });
  }
  map.setFilter("pins-selected", selectedFilter(selectedId));
}

/**
 * Work orders as coloured dots over the plant: hue by status, size by priority, a red ring when
 * overdue. A tap selects one; the summary card lives outside the map.
 */
export default function WorkOrderMapCanvas({
  sites,
  areas,
  pins,
  selectedId,
  onSelect,
  heat,
  label,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const latest = useRef({ sites, areas, pins, selectedId, onSelect, heat });
  const framed = useRef(false);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    latest.current = { sites, areas, pins, selectedId, onSelect, heat };
  });

  useEffect(() => {
    if (!container.current) {
      return;
    }
    const map = new MapLibreMap({
      container: container.current,
      style: MAP_STYLES[theme],
      center: FALLBACK_CENTER,
      zoom: 5,
      attributionControl: { compact: true },
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.on("style.load", () => draw(map, latest.current));
    map.on("click", "pins", (event: MapLayerMouseEvent) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id === "string") {
        latest.current.onSelect(id);
      }
    });
    map.on("click", (event) => {
      if (map.queryRenderedFeatures(event.point, { layers: ["pins"] }).length === 0) {
        latest.current.onSelect(null);
      }
    });
    map.on("mouseenter", "pins", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "pins", () => (map.getCanvas().style.cursor = ""));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      framed.current = false;
    };
    // The map is created once; later changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setStyle(MAP_STYLES[theme]);
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (map?.isStyleLoaded()) {
      draw(map, { sites, areas, pins, selectedId, heat });
    }
  }, [sites, areas, pins, selectedId, heat]);

  // The view stays on the sites, as on the report form.
  useEffect(() => {
    mapRef.current?.setMaxBounds(sitesBounds(sites) ?? undefined);
  }, [sites]);

  // Frame the site once, as soon as there is something to frame.
  useEffect(() => {
    const map = mapRef.current;
    const bounds = boundsOf(sites, pins);
    if (map && bounds && !framed.current) {
      framed.current = true;
      map.fitBounds(bounds, { padding: 48, duration: 0, maxZoom: 18 });
    }
  }, [sites, pins]);

  // A pin picked from the list is brought into view.
  useEffect(() => {
    const map = mapRef.current;
    const pin = pins.find((p) => p.id === selectedId);
    if (map && pin) {
      map.easeTo({ center: pin.position, zoom: Math.max(map.getZoom(), 17), duration: 600 });
    }
    // Only a new selection moves the view, not a refetch of the same pins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return (
    <div
      ref={container}
      role="application"
      aria-label={label}
      className="isg-map h-full w-full overflow-hidden rounded-[22px]"
    />
  );
}
