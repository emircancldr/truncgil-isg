import { Ionicons } from "@expo/vector-icons";
import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { sitesBounds, type LngLat } from "@isg/api-client/report";
import { Camera, Map, Marker, type CameraRef } from "@maplibre/maplibre-react-native";
import { useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { Glass } from "@/components/glass/glass";
import { FALLBACK_VIEW, flatBounds, useMapStyle } from "@/components/map/libre";
import { SiteShapes } from "@/components/site-shapes";
import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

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

/** Close enough to tell one building from the next, as on iOS. */
const CLOSE_ZOOM = 17;
/** Further out than the whole site; the map is kept on the sites. */
const MIN_ZOOM = 12;

const same = (a: LngLat | null, b: LngLat | null) => a?.[0] === b?.[0] && a?.[1] === b?.[1];

/**
 * The site map on Android (MapLibre, no key needed). The pin is put by tapping the map: dragging
 * a marker is not offered here.
 */
export function LocationMap({ sites, areas, pin, onMove, overview, locating, onLocate }: Props) {
  const colors = useColors();
  const mapStyle = useMapStyle();
  const camera = useRef<CameraRef>(null);
  const bounds = useMemo(() => sitesBounds(sites), [sites]);
  // Where the view already is: the first place it opened on, or where the user tapped.
  const shown = useRef(pin);

  // A pin placed by GPS or a label moves the view; one placed by tapping is already in it.
  useEffect(() => {
    if (!pin || same(pin, shown.current)) {
      return;
    }
    shown.current = pin;
    if (overview && bounds) {
      camera.current?.fitBounds(flatBounds(bounds), { duration: 600, easing: "ease" });
    } else {
      camera.current?.easeTo({ center: pin, zoom: CLOSE_ZOOM, duration: 600 });
    }
  }, [pin, overview, bounds]);

  return (
    <View style={[styles.frame, { borderColor: colors.border }]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={mapStyle}
        accessibilityLabel={tr.report.where.map}
        touchRotate={false}
        touchPitch={false}
        compass={false}
        logo={false}
        attributionPosition={{ bottom: spacing.sm, left: spacing.sm }}
        onPress={({ nativeEvent }) => {
          const point: LngLat = [nativeEvent.lngLat[0], nativeEvent.lngLat[1]];
          if (onMove(point)) {
            shown.current = point;
          }
        }}
      >
        <Camera
          ref={camera}
          initialViewState={
            pin && !overview
              ? { center: pin, zoom: CLOSE_ZOOM }
              : bounds
                ? { bounds: flatBounds(bounds) }
                : FALLBACK_VIEW
          }
          minZoom={bounds ? MIN_ZOOM : undefined}
          maxBounds={bounds ? flatBounds(bounds) : undefined}
        />
        <SiteShapes sites={sites} areas={areas} />
        {pin ? (
          <Marker lngLat={pin} anchor="bottom">
            <Ionicons name="location-sharp" size={40} color={colors.primary} />
          </Marker>
        ) : null}
      </Map>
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
