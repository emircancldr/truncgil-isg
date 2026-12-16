import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { radius, spacing, useColors } from "@/theme/theme";

import { AppText } from "./app-text";

/** An error above a form's button, read out as soon as it appears. */
export function FormAlert({ message }: { message: string | null }) {
  const colors = useColors();
  if (!message) {
    return null;
  }
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[styles.box, { backgroundColor: colors.dangerSurface }]}
    >
      <Ionicons name="alert-circle" size={20} color={colors.danger} />
      <AppText variant="caption" color="danger" style={styles.text}>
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
