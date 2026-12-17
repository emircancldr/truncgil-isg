import type { CatalogArea, CatalogSite } from "../generated/model";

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
export function insideMultiPolygon(
  point: LngLat,
  polygons: number[][][][],
): boolean {
  return polygons.some(
    ([outer, ...holes]) =>
      inRing(point, outer) && !holes.some((h) => inRing(point, h)),
  );
}

/** The site whose boundary holds the point; the API decides the same way (OUTSIDE_SITE). */
export function siteAt(
  point: LngLat,
  sites: readonly CatalogSite[],
): CatalogSite | undefined {
  return sites.find(
    (s) =>
      !!s.boundary?.coordinates &&
      insideMultiPolygon(point, s.boundary.coordinates),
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

/** GPS fixes looser than this are shown with a hint to correct the pin by hand. */
export const LOOSE_FIX_METERS = 50;

/** Whether the point may hold the pin: inside a site, or anywhere when no site is drawn. */
export function allowedOnSites(
  point: LngLat,
  sites: readonly CatalogSite[],
): boolean {
  const drawn = sites.filter((s) => s.boundary?.coordinates);
  return drawn.length === 0 || !!siteAt(point, drawn);
}

/**
 * Where a GPS fix puts the pin: on the fix when it is on a site, else at the centre of the
 * nearest site with `outside` set, so the reporter is asked to move it to the hazard.
 */
export function placeOnSites(
  point: LngLat,
  sites: readonly CatalogSite[],
): { position: LngLat; outside: boolean } {
  if (allowedOnSites(point, sites)) {
    return { position: point, outside: false };
  }
  const centre = nearestSite(point, sites)?.center?.coordinates;
  return { position: centre ? [centre[0], centre[1]] : point, outside: true };
}

/**
 * The deepest drawn area under the point ("Teknopark", not the site around it), as the API
 * picks the location of a report; undefined over open ground.
 */
export function areaAt(
  point: LngLat,
  areas: readonly CatalogArea[],
): CatalogArea | undefined {
  return areas
    .filter(
      (a) =>
        !!a.area?.coordinates &&
        insideMultiPolygon(point, [a.area.coordinates]),
    )
    .sort((a, b) => (b.depth ?? 0) - (a.depth ?? 0))[0];
}

/** Corners of a box around every site, widened by `margin` of its size, to keep the map on them. */
export function sitesBounds(
  sites: readonly CatalogSite[],
  margin = 0.25,
): [[number, number], [number, number]] | null {
  const points = sites.flatMap(
    (s) => s.boundary?.coordinates?.flatMap((polygon) => polygon.flat()) ?? [],
  );
  if (points.length === 0) {
    return null;
  }
  const lngs = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  const [west, east, south, north] = [
    Math.min(...lngs),
    Math.max(...lngs),
    Math.min(...lats),
    Math.max(...lats),
  ];
  const dx = Math.max((east - west) * margin, 0.002);
  const dy = Math.max((north - south) * margin, 0.002);
  return [
    [west - dx, south - dy],
    [east + dx, north + dy],
  ];
}
