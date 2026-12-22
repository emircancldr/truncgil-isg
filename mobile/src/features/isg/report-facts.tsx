import type { ReportDetail } from "@isg/api-client";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

/** Who reported what, where and when. */
export function ReportFacts({ report }: { report: ReportDetail }) {
  const t = tr.isg.review;
  const context = report.context;
  const rows = [
    [t.facts.type, report.type ? tr.report.types[report.type].label : undefined],
    [t.facts.category, context?.categoryName],
    [t.facts.place, [context?.siteName, context?.locationName].filter(Boolean).join(" · ")],
    [t.facts.equipment, context?.equipmentName],
    [t.facts.reporter, context?.reporterName],
    [t.facts.source, report.source ? t.source[report.source] : undefined],
    [t.facts.reportedAt, dateTime(report.createdAt)],
  ] as const;
  return (
    <View style={styles.list}>
      {rows.map(([label, value]) => (
        <View key={label} accessible style={styles.row}>
          <AppText variant="caption" color="textMuted">
            {label}
          </AppText>
          <AppText color={value ? "text" : "textMuted"}>{value || t.facts.none}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { gap: 2 },
});
