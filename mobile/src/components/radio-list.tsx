import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";
import { Glass } from "./glass/glass";

type Props<T extends string> = {
  label: string;
  options: { value: T; label: string; detail?: string; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
};

/** One choice out of a few, each a full-width row that is easy to hit with a gloved finger. */
export function RadioList<T extends string>({ label, options, value, onChange }: Props<T>) {
  const colors = useColors();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      <AppText variant="label" accessible={false}>
        {label}
      </AppText>
      <Glass style={styles.box}>
        {options.map((option) => {
          const checked = option.value === value;
          const disabled = option.disabled ?? false;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={[option.label, option.detail].filter(Boolean).join(", ")}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[styles.row, disabled ? styles.disabled : null]}
            >
              <Ionicons
                name={checked ? "radio-button-on" : "radio-button-off"}
                size={22}
                color={checked ? colors.primaryText : colors.textMuted}
              />
              <View style={styles.text}>
                <AppText>{option.label}</AppText>
                {option.detail ? (
                  <AppText variant="caption" color="textMuted">
                    {option.detail}
                  </AppText>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  box: { borderRadius: radius.md, paddingVertical: spacing.xs },
  row: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  text: { flex: 1, paddingVertical: spacing.sm },
  disabled: { opacity: 0.5 },
});
