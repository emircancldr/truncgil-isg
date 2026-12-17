import { Ionicons } from "@expo/vector-icons";
import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { sitesBounds, type LngLat } from "@isg/api-client/report";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, useColorScheme, View } from "react-native";
import MapView, { Marker, Polygon } from "react-native-maps";

import { Glass } from "@/components/glass/glass";
import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { backOnSites, closeUp, regionOf, toLatLng, toLngLat } from "../place/region";

type Props = {
  sites: readonly CatalogSite[];
  areas: readonly CatalogArea[];
  pin: LngLat | null;
  /** Returns false when the pin may not stand there. */
  onMove: (point: LngLat) => boolean;
  /** Shows the whole site instead of the pin: it only waits at the centre to be moved. */
  overview: boolean;
  locating: boolean;
  onLocate: () => void;
};

/** Turkey, when no site is drawn and there is no GPS fix. */
const FALLBACK = { latitude: 39, longitude: 35.2, latitudeDelta: 12, longitudeDelta: 12 };

/** The site map with its boundary, buildings and the pin, which is dragged or put by tapping. */
export function LocationMap({ sites, areas, pin, onMove, overview, locating, onLocate }: Props) {
  const colors = useColors();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const map = useRef<MapView>(null);
  const bounds = useMemo(() => sitesBounds(sites), [sites]);
  const [drops, setDrops] = useState(0);
  const moved = useRef<LngLat | null>(null);

  // A pin placed by GPS moves the view; one placed by hand is already in it.
  useEffect(() => {
    if (pin && (pin[0] !== moved.current?.[0] || pin[1] !== moved.current?.[1])) {
      map.current?.animateToRegion(overview && bounds ? regionOf(bounds) : closeUp(pin), 600);
    }
  }, [pin, overview, bounds]);

  function place(point: LngLat) {
    if (onMove(point)) {
      moved.current = point;
    } else {
      // Draws the pin anew, which takes it back to where it was before the drag.
      setDrops((n) => n + 1);
    }
  }

  return (
    <View style={[styles.frame, { borderColor: colors.border }]}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        accessibilityLabel={tr.report.where.map}
        initialRegion={pin && !overview ? closeUp(pin) : bounds ? regionOf(bounds) : FALLBACK}
        userInterfaceStyle={scheme}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onPress={({ nativeEvent }) => {
          if (nativeEvent.action !== "marker-press") {
            place(toLngLat(nativeEvent.coordinate));
          }
        }}
        onRegionChangeComplete={(region, details) => {
          const back = bounds && details?.isGesture !== false ? backOnSites(region, bounds) : null;
          if (back) {
            map.current?.animateToRegion(back, 300);
          }
        }}
      >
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
        {pin ? (
          <Marker
            key={drops}
            draggable
            coordinate={toLatLng(pin)}
            pinColor={colors.primary}
            onDragEnd={({ nativeEvent }) => place(toLngLat(nativeEvent.coordinate))}
          />
        ) : null}
      </MapView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={locating ? tr.report.where.locating : tr.report.where.locate}
        accessibilityState={{ busy: locating, disabled: locating }}
        disabled={locating}
        onPress={onLocate}
        style={styles.locate}
      >
        <Glass interactive style={styles.locateGlass}>
          {locating ? (
            <ActivityIndicator color={colors.primaryText} />
          ) : (
            <Ionicons name="locate" size={24} color={colors.primaryText} />
          )}
        </Glass>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { height: 360, borderRadius: radius.lg, borderWidth: 1, overflow: "hidden" },
  locate: { position: "absolute", right: spacing.md, bottom: spacing.md },
  locateGlass: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
