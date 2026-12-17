import type { LngLat } from "@isg/api-client/report";
import type { LatLng, Region } from "react-native-maps";

type Bounds = [[west: number, south: number], [east: number, north: number]];

/** GeoJSON writes longitude first, the map components name both. */
export const toLatLng = ([longitude, latitude]: number[]): LatLng => ({ latitude, longitude });
export const toLngLat = ({ latitude, longitude }: LatLng): LngLat => [longitude, latitude];

/** About 350 metres across: close enough to tell one building from the next. */
const CLOSE_UP = 0.003;

export const closeUp = (point: LngLat): Region => ({
  ...toLatLng(point),
  latitudeDelta: CLOSE_UP,
  longitudeDelta: CLOSE_UP,
});

/** The region that shows everything inside the bounds. */
export const regionOf = ([[west, south], [east, north]]: Bounds): Region => ({
  latitude: (south + north) / 2,
  longitude: (west + east) / 2,
  latitudeDelta: north - south,
  longitudeDelta: east - west,
});

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * The closest region whose centre is inside the bounds and that is not wider than them, or null
 * when the given one already is. Keeps the map on the sites: no panning off to the rest of the city.
 */
export function backOnSites(region: Region, bounds: Bounds): Region | null {
  const [[west, south], [east, north]] = bounds;
  const widest = regionOf(bounds);
  // The map widens a region to the shape of the screen, hence the generous limit.
  const tooWide =
    region.latitudeDelta > widest.latitudeDelta * 3 ||
    region.longitudeDelta > widest.longitudeDelta * 3;
  const latitude = clamp(region.latitude, south, north);
  const longitude = clamp(region.longitude, west, east);
  if (tooWide) {
    return { ...widest, latitude, longitude };
  }
  return latitude === region.latitude && longitude === region.longitude
    ? null
    : { ...region, latitude, longitude };
}
