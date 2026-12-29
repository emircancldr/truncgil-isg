import {
  OTHER_RADIUS,
  OTHER_STATUS_COLOR,
  PRIORITY_RADIUS,
  STATUS_COLORS,
  type MapPin,
} from "@isg/api-client/map";
import { StyleSheet, View } from "react-native";

import { tr } from "@/messages/tr";
import { TOUCH_TARGET, useColors } from "@/theme/theme";

/**
 * A work order as the web panel draws it: coloured by status, larger when more urgent, ringed in
 * red when overdue. The area that takes the tap is larger than the dot.
 */
export function PinDot({ pin, selected }: { pin: MapPin; selected: boolean }) {
  const colors = useColors();
  const t = tr.isg.map;
  const size = (PRIORITY_RADIUS[pin.priority ?? ""] ?? OTHER_RADIUS) * (selected ? 3 : 2);
  const label = t.pin(pin.woNo ?? "", pin.title ?? "");
  return (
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
