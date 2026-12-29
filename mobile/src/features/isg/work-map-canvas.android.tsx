import { Camera, Map, Marker } from "@maplibre/maplibre-react-native";
import { useRef } from "react";
import { StyleSheet } from "react-native";

import { FALLBACK_VIEW, flatBounds, useMapStyle } from "@/components/map/libre";
import { SiteShapes } from "@/components/site-shapes";
import { spacing } from "@/theme/theme";

import { PinDot } from "./pin-dot";
import type { CanvasProps } from "./work-map-canvas";

/** A tap on a pin may also reach the map; within this time it does not clear the choice. */
const PIN_TAP_MS = 400;

/** The work map on Android: MapLibre with OpenFreeMap, no key needed. */
export function WorkMapCanvas(props: CanvasProps) {
  const { label, sites, areas, bounds, pins, selectedId, onSelect, top } = props;
  const mapStyle = useMapStyle();
  const pinTapped = useRef(0);
  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={mapStyle}
      accessibilityLabel={label}
      touchRotate={false}
      touchPitch={false}
      compass={false}
      logo={false}
      // Top right: the summary is at the top left and the tab bar floats over the bottom.
      attributionPosition={{ top: top + spacing.sm, right: spacing.sm }}
      onPress={() => {
        if (Date.now() - pinTapped.current > PIN_TAP_MS) {
          onSelect(null);
        }
      }}
    >
      <Camera initialViewState={bounds ? { bounds: flatBounds(bounds) } : FALLBACK_VIEW} />
      <SiteShapes sites={sites} areas={areas} />
      {pins.map((pin) => (
        <Marker
          key={pin.id}
          lngLat={pin.position}
          onPress={() => {
            pinTapped.current = Date.now();
            onSelect(pin.id);
          }}
        >
          <PinDot pin={pin} selected={pin.id === selectedId} />
        </Marker>
      ))}
    </Map>
  );
}
