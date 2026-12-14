"use client";

import type { LocationView, SiteView } from "@isg/api-client";
import { GeolocateControl, Map as MapLibreMap, NavigationControl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useMemo, useReducer, useRef } from "react";

import { FALLBACK_CENTER, MAP_STYLES } from "@/features/map/base-map";

import { boundsOf, type Polygon } from "../outline";
import { createDrawing, type DrawingTool } from "./drawing";
import { AREAS, drawContent, type MapContent } from "./layers";

type Props = {
  site: SiteView | undefined;
  locations: readonly LocationView[];
  editing: boolean;
  /** The edited record, unless it is a new one. */
  editedId: string | undefined;
  /** The shape of the record while it is edited. */
  polygons: readonly Polygon[];
  /** Waiting for the user to draw a polygon. */
  drawing: boolean;
  onOutline: (polygons: Polygon[]) => void;
  /** A saved area was tapped while nothing was being edited. */
  onPick: (id: string) => void;
  /** What to bring into view. */
  focus: readonly Polygon[];
};

/** The plant map of the administrator: the saved shapes, and the drawing tool while editing. */
export default function SiteMap({
  site,
  locations,
  editing,
  editedId,
  polygons,
  drawing,
  onOutline,
  onPick,
  focus,
}: Props) {
  const t = useTranslations("admin.site.map");
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const tool = useRef<DrawingTool | null>(null);
  // Each style starts empty: `ready` says it may be drawn on, and the count re-runs the effects
  // that put the layers and the drawing tool back.
  const ready = useRef(false);
  const [styles, countStyle] = useReducer((count: number) => count + 1, 0);
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";
  const shownTheme = useRef<"light" | "dark">(theme);

  const pick = useEffectEvent((id: unknown) => {
    if (!editing && typeof id === "string" && id) onPick(id);
  });
  const report = useEffectEvent((next: Polygon[]) => onOutline(next));
  const locale = useEffectEvent(() => ({
    "NavigationControl.ZoomIn": t("zoomIn"),
    "NavigationControl.ZoomOut": t("zoomOut"),
    "GeolocateControl.FindMyLocation": t("locate"),
    "GeolocateControl.LocationNotAvailable": t("locateFailed"),
  }));

  useEffect(() => {
    if (!container.current) return;
    const map = new MapLibreMap({
      container: container.current,
      style: MAP_STYLES[shownTheme.current],
      center: FALLBACK_CENTER,
      zoom: 5,
      attributionControl: { compact: true },
      locale: locale(),
    });
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new GeolocateControl({ fitBoundsOptions: { maxZoom: 17 } }), "top-right");
    map.on("style.load", () => {
      ready.current = true;
      countStyle();
    });
    map.on("click", AREAS, (event) => pick(event.features?.[0]?.properties?.id));
    mapRef.current = map;
    return () => {
      ready.current = false;
      tool.current?.destroy();
      tool.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (theme === shownTheme.current) return;
    shownTheme.current = theme;
    ready.current = false;
    // The tool takes its layers off the old style before the new one replaces it.
    tool.current?.destroy();
    tool.current = null;
    mapRef.current?.setStyle(MAP_STYLES[theme], { diff: false });
  }, [theme]);

  const content = useMemo<MapContent>(
    () => ({
      site,
      locations,
      edited: editing ? { id: editedId, polygons } : null,
      dark: theme === "dark",
    }),
    [site, locations, editing, editedId, polygons, theme],
  );
  useEffect(() => {
    if (mapRef.current && ready.current) drawContent(mapRef.current, content);
  }, [content, styles]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !editing || !ready.current) return;
    const created = createDrawing(map, (next) => report(next));
    tool.current = created;
    return () => {
      // A theme change or leaving the page has already taken it down.
      if (tool.current === created) created.destroy();
      tool.current = null;
    };
  }, [editing, styles]);

  useEffect(() => {
    if (editing) tool.current?.show(polygons, drawing);
  }, [editing, polygons, drawing, styles]);

  // On a phone the form is below the map, so the map comes back into view to draw on.
  useEffect(() => {
    if (drawing) container.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [drawing]);

  // Compared by value: the map moves for another place, not for another render.
  const view = boundsOf(focus)?.flat().join();
  useEffect(() => {
    if (!view) return;
    const [west, south, east, north] = view.split(",").map(Number);
    mapRef.current?.fitBounds([west, south, east, north], {
      padding: 56,
      maxZoom: 19,
      duration: 600,
    });
  }, [view]);

  return (
    <div
      ref={container}
      role="application"
      aria-label={t("label")}
      className="isg-map h-full w-full scroll-mt-20 overflow-hidden rounded-[22px]"
    />
  );
}
