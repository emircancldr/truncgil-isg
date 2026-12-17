import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Glass } from "@/components/glass/glass";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

type Props = { title: string; step: number; total: number };

/** The name of the open step and how far along the form is. */
export function StepIndicator({ title, step, total }: Props) {
  const colors = useColors();
  const position = tr.report.step(step + 1, total);
  return (
    <Glass
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${position}, ${title}`}
      style={styles.card}
    >
      <View style={styles.texts}>
        <AppText variant="heading" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {position}
        </AppText>
      </View>
      <View style={styles.bars}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[
              styles.bar,
              { backgroundColor: i <= step ? colors.primary : colors.inputBorder },
              i <= step ? null : styles.ahead,
            ]}
          />
        ))}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.md, borderRadius: radius.lg },
  texts: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    columnGap: spacing.md,
  },
  title: { flexShrink: 1 },
  bars: { flexDirection: "row", gap: spacing.sm },
  bar: { flex: 1, height: 6, borderRadius: radius.pill },
  ahead: { opacity: 0.35 },
});
