import type { FeatureCollectionWorkOrderPin, WorkOrderPin } from "../generated/model";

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
export const OTHER_RADIUS = 6;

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
