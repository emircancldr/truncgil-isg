import { Ionicons } from "@expo/vector-icons";
import type { NotificationView } from "@isg/api-client";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Glass } from "@/components/glass/glass";
import { timeAgo } from "@/lib/format";
import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

const icon = (type: NotificationView["type"]): keyof typeof Ionicons.glyphMap =>
  type === "COMMENT_ADDED"
    ? "chatbubble-ellipses"
    : type === "SLA_THRESHOLD"
      ? "alarm"
      : type?.startsWith("REPORT_")
        ? "document-text"
        : "construct";

type Props = { notification: NotificationView; onPress: () => void };

/** One notification; unread ones carry a dot and a bolder title. */
export function NotificationRow({ notification: n, onPress }: Props) {
  const colors = useColors();
  const t = tr.notifications;
  const unread = !n.readAt;
  const title = n.title ?? t.fallbackTitle;
  const when = timeAgo(n.createdAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, n.body, when, unread ? t.unread : null]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
      style={({ pressed }) => (pressed ? styles.pressed : null)}
    >
      <Glass still style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.accent }]}>
          <Ionicons name={icon(n.type)} size={20} color={colors.onAccent} />
        </View>
        <View style={styles.texts}>
          <AppText variant="label" style={unread ? null : styles.normal}>
            {title}
          </AppText>
          {n.body ? (
            <AppText variant="caption" color="textMuted">
              {n.body}
            </AppText>
          ) : null}
          <AppText variant="caption" color="textMuted">
            {when}
          </AppText>
        </View>
        {unread ? <View style={[styles.dot, { backgroundColor: colors.primary }]} /> : null}
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  texts: { flex: 1, gap: 2 },
  normal: { fontWeight: "500" },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
});
