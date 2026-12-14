import type { Map as MapLibreMap } from "maplibre-gl";
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawSelectMode,
  ValidateNotSelfIntersecting,
} from "terra-draw";
import { TerraDrawMapLibreGLAdapter } from "terra-draw-maplibre-gl-adapter";

import { BRAND_RED } from "@/features/map/base-map";

import { hasHole, type Polygon } from "../outline";

/** About a tenth of a millimetre; Terra Draw refuses coordinates with more decimals than this. */
const PRECISION = 9;
const round = (value: number) => Number(value.toFixed(PRECISION));

function modes() {
  return [
    new TerraDrawPolygonMode({
      validation: ValidateNotSelfIntersecting,
      styles: {
        fillColor: BRAND_RED,
        fillOpacity: 0.18,
        outlineColor: BRAND_RED,
        outlineWidth: 3,
        closingPointColor: BRAND_RED,
        closingPointWidth: 7,
      },
    }),
    new TerraDrawSelectMode({
      allowManualDeselection: false,
      // Without keys: Delete would drop the whole shape while the user is thinking of a corner.
      keyEvents: null,
      flags: {
        polygon: {
          feature: {
            validation: ValidateNotSelfIntersecting,
            coordinates: { draggable: true, midpoints: { draggable: true }, deletable: true },
          },
        },
      },
      styles: {
        selectedPolygonColor: BRAND_RED,
        selectedPolygonFillOpacity: 0.18,
        selectedPolygonOutlineColor: BRAND_RED,
        selectedPolygonOutlineWidth: 3,
        selectionPointColor: "#ffffff",
        selectionPointWidth: 7,
        selectionPointOutlineColor: BRAND_RED,
        selectionPointOutlineWidth: 2.5,
        midPointColor: BRAND_RED,
        midPointWidth: 4,
        midPointOutlineColor: "#ffffff",
        midPointOutlineWidth: 1.5,
      },
    }),
  ];
}

/**
 * Drawing and corner editing on the map. `onChange` gets the whole shape after every finished
 * polygon and every moved, added or removed corner. Create it again after a style change, which
 * drops its layers.
 */
export function createDrawing(map: MapLibreMap, onChange: (polygons: Polygon[]) => void) {
  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map, coordinatePrecision: PRECISION }),
    modes: modes(),
  });
  let shown: readonly Polygon[] | null = null;
  let held: readonly Polygon[] = [];
  draw.start();
  draw.setMode("select");

  draw.on("finish", () => {
    const drawn = draw
      .getSnapshot()
      .flatMap(({ geometry, properties }) =>
        geometry.type === "Polygon" && properties.mode === "polygon" && !properties.currentlyDrawing
          ? [geometry.coordinates as Polygon]
          : [],
      );
    const next = [...held, ...drawn];
    shown = next;
    onChange(next);
  });

  return {
    /** Shows the shape with its corners, or waits for a new polygon next to it. */
    show(polygons: readonly Polygon[], drawing: boolean) {
      const mode = drawing ? "polygon" : "select";
      if (polygons === shown && draw.getMode() === mode) return;
      if (polygons !== shown) {
        draw.setMode("select");
        draw.clear();
        shown = polygons;
        held = polygons.filter(hasHole);
        draw.addFeatures(
          polygons
            .filter((polygon) => !hasHole(polygon))
            .map((polygon) => ({
              type: "Feature",
              properties: { mode: "polygon" },
              geometry: {
                type: "Polygon",
                coordinates: polygon.map((ring) => ring.map((point) => point.map(round))),
              },
            })),
        );
      }
      draw.setMode(mode);
      const last = draw.getSnapshot().findLast(({ properties }) => properties.mode === "polygon");
      if (!drawing && last?.id !== undefined) {
        draw.selectFeature(last.id);
      }
    },
    destroy: () => draw.stop(),
  };
}

export type DrawingTool = ReturnType<typeof createDrawing>;
