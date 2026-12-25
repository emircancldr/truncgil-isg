import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";
import { Glass } from "./glass/glass";

type Props<T extends string> = {
  /** Read out for the whole control, such as "Görev durumu". */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * A glass row of tabs for switching a list. Two or three share the width; more, or large
 * text, scroll sideways, so long Turkish labels are never broken apart.
 */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  const colors = useColors();
  const { fontScale } = useWindowDimensions();
  const scroll = options.length > 3 || fontScale > 1.3;
  const tabs = options.map((option) => {
    const selected = option.value === value;
    return (
      <Pressable
        key={option.value}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        onPress={() => onChange(option.value)}
        style={[
          styles.tab,
          scroll ? styles.wide : styles.fill,
          selected ? { backgroundColor: colors.primary } : null,
        ]}
      >
        <AppText variant="label" color={selected ? "onPrimary" : "text"}>
          {option.label}
        </AppText>
      </Pressable>
    );
  });
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label}>
      <Glass style={styles.bar}>
        {scroll ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {tabs}
          </ScrollView>
        ) : (
          tabs
        )}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", padding: spacing.xs, borderRadius: radius.pill },
  tab: {
    minHeight: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  fill: { flex: 1 },
  wide: { paddingHorizontal: spacing.lg },
});
