import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Glass } from "@/components/glass/glass";
import { radius, spacing, useColors } from "@/theme/theme";

type Props = {
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
};

/** One of the report types; the chosen one gets a red outline and a tick, not only a colour. */
export function TypeCard({ label, hint, icon, selected, onPress }: Props) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.outline,
        { borderColor: selected ? colors.primaryText : "transparent" },
        pressed ? styles.pressed : null,
      ]}
    >
      <Glass interactive style={styles.card}>
        <View style={[styles.icon, { backgroundColor: selected ? colors.primary : colors.accent }]}>
          <Ionicons name={icon} size={22} color={selected ? colors.onPrimary : colors.onAccent} />
        </View>
        <View style={styles.texts}>
          <AppText variant="label">{label}</AppText>
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        </View>
        <Ionicons
          name={selected ? "checkmark-circle" : "ellipse-outline"}
          size={24}
          color={selected ? colors.primaryText : colors.inputBorder}
        />
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Outside the glass: Liquid Glass ignores borders of its own.
  outline: { borderWidth: 2, borderRadius: radius.lg + 2 },
  pressed: { transform: [{ scale: 0.98 }] },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  texts: { flex: 1, gap: 2 },
});
