import { StyleSheet, View } from "react-native";
import MapView, { Marker } from "react-native-maps";

import { radius } from "@/theme/theme";

/** A small still map with a pin; the place is also written out in text beside it. */
export function PointMap({ point }: { point: readonly number[] }) {
  const [longitude, latitude] = point;
  return (
    <View style={styles.map} accessibilityElementsHidden importantForAccessibility="no">
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={{ latitude, longitude, latitudeDelta: 0.004, longitudeDelta: 0.004 }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
      >
        <Marker coordinate={{ latitude, longitude }} />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { height: 180, borderRadius: radius.md, overflow: "hidden" },
});
