import type { CatalogArea, CatalogSite } from "@isg/api-client";
import {
  allowedOnSites,
  areaAt,
  insideMultiPolygon,
  nearestSite,
  placeOnSites,
  siteAt,
  sitesBounds,
} from "@isg/api-client/report";
import { describe, expect, it } from "vitest";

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

  it("keeps the pin on a site, and lets it go anywhere when no site is drawn", () => {
    expect(allowedOnSites([29.1, 40.1], [plant, depot])).toBe(true);
    expect(allowedOnSites([31, 40], [plant, depot])).toBe(false);
    expect(allowedOnSites([31, 40], [])).toBe(true);
  });

  it("drops a fix on the site where it is, and one off the site at the nearest centre", () => {
    expect(placeOnSites([29.1, 40.1], [plant])).toEqual({
      position: [29.1, 40.1],
      outside: false,
    });
    expect(placeOnSites([31.9, 39.4], [plant, depot])).toEqual({
      position: [32.5, 39.5],
      outside: true,
    });
  });

  it("names the deepest area under the pin", () => {
    const building: CatalogArea = {
      name: "Teknopark",
      depth: 1,
      area: { type: "Polygon", coordinates: [square(29, 40, 0.3)] },
    };
    const workshop: CatalogArea = {
      name: "Prototip Atölyesi",
      depth: 2,
      area: { type: "Polygon", coordinates: [square(29.1, 40.1, 0.1)] },
    };
    expect(areaAt([29.15, 40.15], [building, workshop])?.name).toBe("Prototip Atölyesi");
    expect(areaAt([29.05, 40.05], [building, workshop])?.name).toBe("Teknopark");
    expect(areaAt([29.9, 40.9], [building, workshop])).toBeUndefined();
  });

  it("frames every site with a margin to lock the map on", () => {
    expect(sitesBounds([depot], 0.25)).toEqual([
      [31.75, 38.75],
      [33.25, 40.25],
    ]);
    expect(sitesBounds([])).toBeNull();
  });
});
