import type { CatalogSite } from "@isg/api-client";
import { describe, expect, it } from "vitest";

import { boundsOf, matchBy, pinsGeoJson, toPins } from "./map-data";

const feature = (id: string | undefined, coordinates?: number[]) => ({
  type: "Feature",
  geometry: coordinates ? { type: "Point", coordinates } : undefined,
  properties: { id, woNo: `IE-${id}`, status: "OPEN", priority: "P2", overdue: id === "b" },
});

describe("map data", () => {
  it("keeps only pins that have an id and a position", () => {
    const pins = toPins({
      type: "FeatureCollection",
      features: [feature("a", [29.43, 40.8]), feature(undefined, [29.4, 40.8]), feature("c")],
    });
    expect(pins.map((p) => p.id)).toEqual(["a"]);
    expect(pins[0].position).toEqual([29.43, 40.8]);
  });

  it("turns pins into GeoJSON with the fields the layers style by", () => {
    const [pin] = pinsGeoJson(toPins({ features: [feature("b", [1, 2])] })).features;
    expect(pin.properties).toEqual({ id: "b", status: "OPEN", priority: "P2", overdue: true });
    expect(pin.geometry.coordinates).toEqual([1, 2]);
  });

  it("builds a match expression with a fallback", () => {
    expect(matchBy("priority", { P1: 11, P2: 9 }, 6)).toEqual([
      "match",
      ["get", "priority"],
      "P1",
      11,
      "P2",
      9,
      6,
    ]);
  });

  it("frames the site boundaries, else the pins, else nothing", () => {
    const site: CatalogSite = {
      boundary: {
        type: "MultiPolygon",
        coordinates: [
          [
            [
              [29.43, 40.8],
              [29.438, 40.8],
              [29.438, 40.805],
              [29.43, 40.8],
            ],
          ],
        ],
      },
    };
    expect(boundsOf([site])).toEqual([
      [29.43, 40.8],
      [29.438, 40.805],
    ]);
    const pins = toPins({ features: [feature("a", [1, 2]), feature("b", [3, -1])] });
    expect(boundsOf([], pins)).toEqual([
      [1, -1],
      [3, 2],
    ]);
    expect(boundsOf([], [])).toBeNull();
  });
});
