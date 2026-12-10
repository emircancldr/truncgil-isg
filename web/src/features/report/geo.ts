import type { CatalogSite } from "@isg/api-client";

export type LngLat = [number, number];

/** Ray casting over one ring; GeoJSON rings are closed, so the last point repeats the first. */
function inRing(point: LngLat, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (
      yi > point[1] !== yj > point[1] &&
      point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Inside the outer ring and outside its holes, for any polygon of the multipolygon. */
export function insideMultiPolygon(point: LngLat, polygons: number[][][][]): boolean {
  return polygons.some(
    ([outer, ...holes]) => inRing(point, outer) && !holes.some((h) => inRing(point, h)),
  );
}

/** The site whose boundary holds the point; the API decides the same way (OUTSIDE_SITE). */
export function siteAt(point: LngLat, sites: readonly CatalogSite[]): CatalogSite | undefined {
  return sites.find(
    (s) => !!s.boundary?.coordinates && insideMultiPolygon(point, s.boundary.coordinates),
  );
}

/** The site to open the map on: the one around the point, else the closest centre, else the first. */
export function nearestSite(
  point: LngLat | null,
  sites: readonly CatalogSite[],
): CatalogSite | undefined {
  if (!point) {
    return sites.find((s) => s.center) ?? sites[0];
  }
  return (
    siteAt(point, sites) ??
    [...sites]
      .filter((s) => s.center?.coordinates)
      .sort((a, b) => distance(point, a) - distance(point, b))[0] ??
    sites[0]
  );
}

const distance = (p: LngLat, s: CatalogSite) => {
  const [x, y] = s.center!.coordinates as number[];
  return (x - p[0]) ** 2 + (y - p[1]) ** 2;
};
