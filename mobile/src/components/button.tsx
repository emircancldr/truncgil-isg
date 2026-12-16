import { ActivityIndicator, Pressable, StyleSheet } from "react-native";

import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  /** Shows a spinner and ignores presses while a request runs. */
  busy?: boolean;
};

export function Button({ label, onPress, variant = "primary", disabled, busy }: Props) {
  const colors = useColors();
  const inactive = disabled || busy;
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(busy) }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary
            ? pressed
              ? colors.primaryPressed
              : colors.primary
            : pressed
              ? colors.border
              : colors.secondary,
        },
        disabled && !busy ? styles.disabled : null,
      ]}
    >
      {busy ? <ActivityIndicator color={primary ? colors.onPrimary : colors.text} /> : null}
      <AppText variant="label" color={primary ? "onPrimary" : "text"} style={styles.label}>
        {label}
      </AppText>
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
});
