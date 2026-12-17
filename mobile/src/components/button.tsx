import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";
import { Glass } from "./glass/glass";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  /** Shows a spinner and ignores presses while a request runs. */
  busy?: boolean;
};

export function Button({ label, onPress, variant = "primary", icon, disabled, busy }: Props) {
  const colors = useColors();
  const primary = variant === "primary";
  const color = primary ? colors.onPrimary : colors.text;
  const content = (
    <>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : icon ? (
        <Ionicons name={icon} size={20} color={color} />
      ) : null}
      <AppText variant="label" color={primary ? "onPrimary" : "text"} style={styles.label}>
        {label}
      </AppText>
    </>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.pressed : null)}
    >
      {disabled && !busy ? (
        // Glass disappears inside a faded view, so a disabled button is a plain one.
        <View
          style={[
            styles.button,
            styles.disabled,
            { backgroundColor: primary ? colors.primary : colors.secondary },
          ]}
        >
          {content}
        </View>
      ) : (
        <Glass interactive primary={primary} style={styles.button}>
          {content}
        </Glass>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    // A minimum, not a height: the button grows with the system text size.
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  label: { textAlign: "center", flexShrink: 1 },
  disabled: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.98 }] },
});
