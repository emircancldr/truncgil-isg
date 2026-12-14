import { useState } from "react";

/** GeoJSON polygon coordinates: the outer ring, then the holes. */
export type Polygon = number[][][];

/** Terra Draw moves corners of plain polygons only; a shape with a courtyard is redrawn whole. */
export const hasHole = (polygon: Polygon) => polygon.length > 1;

/** West-south and east-north corners around the polygons. */
export function boundsOf(
  polygons: readonly Polygon[],
): [[number, number], [number, number]] | null {
  const points = polygons.flat(2);
  if (points.length === 0) return null;
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}

type Drawing = "replace" | "add" | null;

/**
 * The shape of the record being edited, shared by its form and the map. `key` names the record
 * and its version: when it changes, the shape saved on the server replaces the edited one.
 */
export function useOutline(key: string, saved: readonly Polygon[]) {
  const fresh = { key, polygons: saved, drawing: null as Drawing };
  const [state, setState] = useState(fresh);
  if (state.key !== key) {
    setState(fresh);
  }
  const change = (next: Partial<typeof fresh>) => setState((old) => ({ ...old, ...next }));
  return {
    polygons: state.polygons,
    drawing: state.drawing,
    /** Starts a new polygon, instead of the current shape or as another part of it. */
    draw: (how: "replace" | "add") => change({ drawing: how }),
    cancel: () => change({ drawing: null }),
    remove: () => change({ polygons: [], drawing: null }),
    /** What the map reports after a polygon is finished or a corner is moved. */
    update: (polygons: readonly Polygon[]) => change({ polygons, drawing: null }),
  };
}

export type Outline = ReturnType<typeof useOutline>;
