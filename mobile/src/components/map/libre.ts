import type { CatalogArea, CatalogSite } from "@isg/api-client";
import type { LngLatBounds } from "@maplibre/maplibre-react-native";
import { useColorScheme } from "react-native";

/**
 * The base map on Android: OpenFreeMap needs no key, as on the web panel. Another style (a
 * company tile server, say) can be set with EXPO_PUBLIC_MAP_STYLE_LIGHT and _DARK.
 */
const MAP_STYLES = {
  light: process.env.EXPO_PUBLIC_MAP_STYLE_LIGHT || "https://tiles.openfreemap.org/styles/positron",
  dark: process.env.EXPO_PUBLIC_MAP_STYLE_DARK || "https://tiles.openfreemap.org/styles/dark",
};

export const useMapStyle = () => MAP_STYLES[useColorScheme() === "dark" ? "dark" : "light"];

/** Turkey, when no site is drawn and there is no GPS fix. */
export const FALLBACK_VIEW = { center: [35.2, 39] as [number, number], zoom: 5 };

/** As sitesBounds gives them, written the way MapLibre takes them. */
export const flatBounds = ([[west, south], [east, north]]: [
  [number, number],
  [number, number],
]): LngLatBounds => [west, south, east, north];

/** The site boundaries and their buildings as one collection, told apart by `kind`. */
export function shapesOf(
  sites: readonly CatalogSite[],
  areas: readonly CatalogArea[],
): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: [
      ...sites.flatMap((site): GeoJSON.Feature[] =>
        site.boundary?.coordinates
          ? [
              {
                type: "Feature",
                properties: { kind: "site" },
                geometry: { type: "MultiPolygon", coordinates: site.boundary.coordinates },
              },
            ]
          : [],
      ),
      ...areas.flatMap((area): GeoJSON.Feature[] =>
        area.area?.coordinates
          ? [
              {
                type: "Feature",
                properties: { kind: "area" },
                geometry: { type: "Polygon", coordinates: area.area.coordinates },
              },
            ]
          : [],
      ),
    ],
  };
}
