import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";
import { Glass } from "./glass/glass";

type Props = {
  title: string;
  subtitle?: string;
  /** Short state shown as a coloured badge, such as "Atandı". */
  badge?: string;
  /** One more line, such as a deadline; red when `urgent`. */
  note?: string;
  urgent?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Makes the row a button with an arrow. */
  onPress?: () => void;
};

export function ListItem({ title, subtitle, badge, note, urgent, icon, onPress }: Props) {
  const colors = useColors();
  const content = (
    <>
      {icon ? <Ionicons name={icon} size={22} color={colors.primaryText} /> : null}
      <View style={styles.texts}>
        <AppText variant="label">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color="textMuted">
            {subtitle}
          </AppText>
        ) : null}
        {note ? (
          <AppText variant="caption" color={urgent ? "danger" : "textMuted"}>
            {note}
          </AppText>
        ) : null}
        {badge ? (
          <View style={[styles.badge, { backgroundColor: colors.accent }]}>
            <AppText variant="caption" color="onAccent">
              {badge}
            </AppText>
          </View>
        ) : null}
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null}
    </>
  );
  const spoken = [title, subtitle, note, badge].filter(Boolean).join(", ");

  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.pressed : null)}
    >
      <Glass interactive style={styles.row}>
        {content}
      </Glass>
    </Pressable>
  ) : (
    <Glass still accessible accessibilityLabel={spoken} style={styles.row}>
      {content}
    </Glass>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET,
    padding: spacing.lg,
    gap: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.lg,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  texts: { flex: 1, gap: spacing.xs },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
});
