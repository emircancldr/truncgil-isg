import type { MapPin } from "@isg/api-client/map";
import { Marker } from "react-native-maps";

import { toLatLng } from "@/features/report/place/region";

import { PinDot } from "./pin-dot";

type Props = { pin: MapPin; selected: boolean; onSelect: (id: string) => void };

/** A work order on the iOS map. */
export function PinMarker({ pin, selected, onSelect }: Props) {
  return (
    <Marker
      coordinate={toLatLng(pin.position)}
      anchor={{ x: 0.5, y: 0.5 }}
      // A marker is a still picture of its view; the key of the parent redraws it on selection.
      tracksViewChanges={false}
      zIndex={selected ? 1 : 0}
      onPress={() => onSelect(pin.id)}
    >
      <PinDot pin={pin} selected={selected} />
    </Marker>
  );
}
