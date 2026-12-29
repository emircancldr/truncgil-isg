import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { GeoJSONSource, Layer, type LayerProps } from "@maplibre/maplibre-react-native";
import { useMemo } from "react";

import { useColors } from "@/theme/theme";

import { shapesOf } from "./map/libre";

type Props = { sites: readonly CatalogSite[]; areas: readonly CatalogArea[] };

type Filter = Extract<LayerProps, { type: "fill" }>["filter"];
const SITE: Filter = ["==", ["get", "kind"], "site"];
const AREA: Filter = ["==", ["get", "kind"], "area"];

/** The site boundaries and the buildings on them, drawn as on iOS: a dashed red outline. */
export function SiteShapes({ sites, areas }: Props) {
  const colors = useColors();
  const data = useMemo(() => shapesOf(sites, areas), [sites, areas]);
  return (
    <GeoJSONSource id="site-shapes" data={data}>
      <Layer
        id="site-fill"
        type="fill"
        filter={SITE}
        paint={{ "fill-color": colors.primary, "fill-opacity": 0.07 }}
      />
      <Layer
        id="area-fill"
        type="fill"
        filter={AREA}
        paint={{ "fill-color": colors.primary, "fill-opacity": 0.12 }}
      />
      <Layer
        id="area-line"
        type="line"
        filter={AREA}
        paint={{ "line-color": colors.primary, "line-opacity": 0.5, "line-width": 1 }}
      />
      <Layer
        id="site-line"
        type="line"
        filter={SITE}
        paint={{ "line-color": colors.primary, "line-width": 2.5, "line-dasharray": [3, 2] }}
      />
    </GeoJSONSource>
  );
}
