import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { Polygon } from "react-native-maps";

import { toLatLng } from "@/features/report/place/region";
import { useColors } from "@/theme/theme";

type Props = { sites: readonly CatalogSite[]; areas: readonly CatalogArea[] };

/** The site boundaries and the buildings on them, as children of a map. */
export function SiteShapes({ sites, areas }: Props) {
  const colors = useColors();
  return (
    <>
      {sites.flatMap((site) =>
        (site.boundary?.coordinates ?? []).map(([outline, ...holes], i) => (
          <Polygon
            key={`${site.id}-${i}`}
            coordinates={outline.map(toLatLng)}
            holes={holes.map((hole) => hole.map(toLatLng))}
            strokeColor={colors.primary}
            strokeWidth={2.5}
            lineDashPattern={[8, 5]}
            fillColor={`${colors.primary}12`}
          />
        )),
      )}
      {areas.map((area) =>
        area.area?.coordinates ? (
          <Polygon
            key={area.id}
            coordinates={area.area.coordinates[0].map(toLatLng)}
            strokeColor={`${colors.primary}80`}
            strokeWidth={1}
            fillColor={`${colors.primary}1f`}
          />
        ) : null,
      )}
    </>
  );
}
