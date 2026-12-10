import type { CatalogSite } from "@isg/api-client";
import { describe, expect, it } from "vitest";

import { insideMultiPolygon, nearestSite, siteAt } from "./geo";

const square = (x: number, y: number, size: number) => [
  [x, y],
  [x + size, y],
  [x + size, y + size],
  [x, y + size],
  [x, y],
];

const plant: CatalogSite = {
  id: "plant",
  boundary: { type: "MultiPolygon", coordinates: [[square(29, 40, 1), square(29.4, 40.4, 0.2)]] },
  center: { type: "Point", coordinates: [29.5, 40.5] },
};
const depot: CatalogSite = {
  id: "depot",
  boundary: { type: "MultiPolygon", coordinates: [[square(32, 39, 1)]] },
  center: { type: "Point", coordinates: [32.5, 39.5] },
};

describe("geo", () => {
  it("knows inside, outside and holes", () => {
    const polygons = plant.boundary!.coordinates!;
    expect(insideMultiPolygon([29.1, 40.1], polygons)).toBe(true);
    expect(insideMultiPolygon([29.5, 40.5], polygons)).toBe(false); // in the hole
    expect(insideMultiPolygon([31, 40], polygons)).toBe(false);
  });

  it("finds the site under the pin, else the closest one", () => {
    expect(siteAt([32.2, 39.2], [plant, depot])?.id).toBe("depot");
    expect(siteAt([35, 35], [plant, depot])).toBeUndefined();
    expect(nearestSite([31.9, 39.4], [plant, depot])?.id).toBe("depot");
    expect(nearestSite(null, [plant, depot])?.id).toBe("plant");
    expect(nearestSite([0, 0], [])).toBeUndefined();
  });
});
