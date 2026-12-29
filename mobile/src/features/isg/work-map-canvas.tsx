import type { CatalogArea, CatalogSite } from "@isg/api-client";
import type { MapPin } from "@isg/api-client/map";
import { StyleSheet, useColorScheme } from "react-native";
import MapView from "react-native-maps";

import { SiteShapes } from "@/components/site-shapes";
import { regionOf } from "@/features/report/place/region";

import { PinMarker } from "./pin-marker";

export type CanvasProps = {
  label: string;
  sites: readonly CatalogSite[];
  areas: readonly CatalogArea[];
  bounds: [[number, number], [number, number]] | null;
  pins: MapPin[];
  selectedId: string | null;
  /** Null when the map itself is tapped. */
  onSelect: (id: string | null) => void;
  /** Space taken at the top of the screen, for the map's own controls. */
  top: number;
};

/** Turkey, when no site boundary is drawn. */
const FALLBACK = { latitude: 39, longitude: 35.2, latitudeDelta: 12, longitudeDelta: 12 };

/** The work map on iOS: Apple Maps. */
export function WorkMapCanvas({
  label,
  sites,
  areas,
  bounds,
  pins,
  selectedId,
  onSelect,
}: CanvasProps) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      accessibilityLabel={label}
      initialRegion={bounds ? regionOf(bounds) : FALLBACK}
      userInterfaceStyle={scheme}
      showsPointsOfInterests={false}
      toolbarEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      onPress={({ nativeEvent }) => {
        if (nativeEvent.action !== "marker-press") {
          onSelect(null);
        }
      }}
    >
      <SiteShapes sites={sites} areas={areas} />
      {pins.map((pin) => (
        <PinMarker
          key={`${pin.id}-${pin.status}-${pin.overdue}-${pin.id === selectedId}`}
          pin={pin}
          selected={pin.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </MapView>
  );
}
