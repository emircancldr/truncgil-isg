import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { radius, spacing, useColors } from "@/theme/theme";

import { AppText } from "./app-text";

/** Something the user should look at before going on; unlike FormAlert, not an error. */
type Props = { message: string; icon?: keyof typeof Ionicons.glyphMap };

export function Notice({ message, icon = "information-circle" }: Props) {
  const colors = useColors();
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      style={[styles.box, { backgroundColor: colors.accent }]}
    >
      <Ionicons name={icon} size={20} color={colors.onAccent} />
      <AppText variant="caption" color="onAccent" style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});
