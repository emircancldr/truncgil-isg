import { Ionicons } from "@expo/vector-icons";
import { Camera, Map, Marker } from "@maplibre/maplibre-react-native";
import { StyleSheet, View } from "react-native";

import { radius, useColors } from "@/theme/theme";

import { useMapStyle } from "./map/libre";

/** A small still map with a pin; the place is also written out in text beside it. */
export function PointMap({ point }: { point: readonly number[] }) {
  const colors = useColors();
  const mapStyle = useMapStyle();
  const center: [number, number] = [point[0], point[1]];
  return (
    <View style={styles.map} accessibilityElementsHidden importantForAccessibility="no">
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={mapStyle}
        dragPan={false}
        touchZoom={false}
        doubleTapZoom={false}
        touchRotate={false}
        touchPitch={false}
        compass={false}
        logo={false}
        attributionPosition={{ bottom: 4, left: 4 }}
      >
        <Camera initialViewState={{ center, zoom: 16 }} />
        <Marker lngLat={center} anchor="bottom">
          <Ionicons name="location-sharp" size={32} color={colors.primary} />
        </Marker>
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { height: 180, borderRadius: radius.md, overflow: "hidden" },
});
