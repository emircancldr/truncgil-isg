import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { TOUCH_TARGET, useColors } from "@/theme/theme";

import { Glass } from "./glass/glass";

type Props = { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void };

/** A round glass button; its label is only read aloud. */
export function IconButton({ icon, label, onPress }: Props) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      <Glass interactive style={styles.circle}>
        <Ionicons name={icon} size={24} color={colors.text} />
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
