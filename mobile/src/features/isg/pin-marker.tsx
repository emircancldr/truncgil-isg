import {
  OTHER_RADIUS,
  OTHER_STATUS_COLOR,
  PRIORITY_RADIUS,
  STATUS_COLORS,
  type MapPin,
} from "@isg/api-client/map";
import { StyleSheet, View } from "react-native";
import { Marker } from "react-native-maps";

import { toLatLng } from "@/features/report/place/region";
import { tr } from "@/messages/tr";
import { TOUCH_TARGET, useColors } from "@/theme/theme";

type Props = { pin: MapPin; selected: boolean; onSelect: (id: string) => void };

/**
 * A work order on the map, drawn as the web panel draws it: coloured by status, larger when more
 * urgent, ringed in red when overdue. The area that takes the tap is larger than the dot.
 */
export function PinMarker({ pin, selected, onSelect }: Props) {
  const colors = useColors();
  const t = tr.isg.map;
  const size = (PRIORITY_RADIUS[pin.priority ?? ""] ?? OTHER_RADIUS) * (selected ? 3 : 2);
  const label = t.pin(pin.woNo ?? "", pin.title ?? "");
  return (
    <Marker
      coordinate={toLatLng(pin.position)}
      anchor={{ x: 0.5, y: 0.5 }}
      // A marker is a still picture of its view; the key of the parent redraws it on selection.
      tracksViewChanges={false}
      zIndex={selected ? 1 : 0}
      onPress={() => onSelect(pin.id)}
    >
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={pin.overdue ? `${label}, ${t.overdue}` : label}
        style={styles.hit}
      >
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: STATUS_COLORS[pin.status ?? ""] ?? OTHER_STATUS_COLOR,
            borderColor: pin.overdue ? colors.danger : "#ffffff",
            borderWidth: pin.overdue ? 3 : 2,
          }}
        />
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
});
