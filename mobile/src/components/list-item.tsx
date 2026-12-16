import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";

type Props = {
  title: string;
  subtitle?: string;
  /** Short state shown as a coloured badge, such as "Atandı". */
  badge?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Makes the row a button with an arrow. */
  onPress?: () => void;
};

export function ListItem({ title, subtitle, badge, icon, onPress }: Props) {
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
  const box = [styles.row, { backgroundColor: colors.card, borderColor: colors.border }];
  const spoken = [title, subtitle, badge].filter(Boolean).join(", ");

  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={({ pressed }) => [box, pressed ? { backgroundColor: colors.secondary } : null]}
    >
      {content}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={spoken} style={box}>
      {content}
    </View>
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
    borderWidth: StyleSheet.hairlineWidth,
  },
  texts: { flex: 1, gap: spacing.xs },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
});
