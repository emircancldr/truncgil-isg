import type {
  CatalogArea,
  CatalogSite,
  FeatureCollectionWorkOrderPin,
  WorkOrderPin,
} from "@isg/api-client";

/** Same hues as the status chips, so a pin and its card read alike. */
export const STATUS_COLORS: Record<string, string> = {
  OPEN: "#0ea5e9",
  ASSIGNED: "#6366f1",
  IN_PROGRESS: "#e84f28",
  ON_HOLD: "#f59e0b",
  RESOLVED: "#8b5cf6",
  RETURNED: "#f43f5e",
  CLOSED: "#10b981",
  CANCELLED: "#94a3b8",
};
export const OTHER_STATUS_COLOR = "#94a3b8";

/** Pin radius in pixels: the more urgent, the larger. */
export const PRIORITY_RADIUS: Record<string, number> = { P1: 11, P2: 9, P3: 7.5, P4: 6 };
const OTHER_RADIUS = 6;

/** Statuses a work order passes through before it is closed: the map filter offers these. */
export const OPEN_STATUSES = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "RESOLVED",
  "RETURNED",
] as const;
export const PRIORITIES = ["P1", "P2", "P3", "P4"] as const;

/** A MapLibre `match` expression from a lookup table, with a fallback for unknown values. */
export function matchBy<T extends string | number>(
  property: string,
  table: Record<string, T>,
  fallback: T,
): unknown[] {
  return ["match", ["get", property], ...Object.entries(table).flat(), fallback];
}

export const pinColor = () => matchBy("status", STATUS_COLORS, OTHER_STATUS_COLOR);
export const pinRadius = () => matchBy("priority", PRIORITY_RADIUS, OTHER_RADIUS);

type Point = { type: "Point"; coordinates: number[] };
type Polygon = { type: "Polygon"; coordinates: number[][][] };
/** The bits of GeoJSON the layers need; MapLibre accepts them as source data. */
export type Collection<G> = {
  type: "FeatureCollection";
  features: { type: "Feature"; properties: Record<string, unknown>; geometry: G }[];
};

/** A pin with a position; ones without an id or coordinates cannot be drawn or selected. */
export type MapPin = WorkOrderPin & { id: string; position: [number, number] };

export function toPins(collection: FeatureCollectionWorkOrderPin | undefined): MapPin[] {
  return (collection?.features ?? []).flatMap((feature) => {
    const [lng, lat] = feature.geometry?.coordinates ?? [];
    const id = feature.properties?.id;
    if (!id || lng === undefined || lat === undefined) {
      return [];
    }
    return [{ ...feature.properties, id, position: [lng, lat] as [number, number] }];
  });
}

export function pinsGeoJson(pins: readonly MapPin[]): Collection<Point> {
  return {
    type: "FeatureCollection",
    features: pins.map((pin) => ({
      type: "Feature",
      properties: {
        id: pin.id,
        status: pin.status ?? "",
        priority: pin.priority ?? "",
        overdue: pin.overdue === true,
      },
      geometry: { type: "Point", coordinates: pin.position },
    })),
  };
}

export function areasGeoJson(areas: readonly CatalogArea[]): Collection<Polygon> {
  return {
    type: "FeatureCollection",
    features: areas
      .filter((a) => a.area?.coordinates)
      .map((a) => ({
        type: "Feature",
        properties: { name: a.name ?? "", depth: a.depth ?? 1 },
        geometry: { type: "Polygon", coordinates: a.area!.coordinates! },
      })),
  };
}

type Bounds = [[number, number], [number, number]];

/** West-south and east-north corners around every site boundary, or around the pins without one. */
export function boundsOf(
  sites: readonly CatalogSite[],
  pins: readonly MapPin[] = [],
): Bounds | null {
  const points: number[][] = sites.flatMap(
    (s) => s.boundary?.coordinates?.flatMap((polygon) => polygon.flat()) ?? [],
  );
  if (points.length === 0) {
    points.push(...pins.map((p) => p.position));
  }
  if (points.length === 0) {
    return null;
  }
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}
