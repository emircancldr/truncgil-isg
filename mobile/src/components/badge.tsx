import { StyleSheet, View } from "react-native";

import { radius, spacing, useColors } from "@/theme/theme";

import { AppText } from "./app-text";

/** A record's state at the top of its page, such as "Atandı". */
export function Badge({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={[styles.badge, { backgroundColor: colors.accent }]}>
      <AppText variant="label" color="onAccent">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});
