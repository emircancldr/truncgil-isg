import { useGetReportTimeline, useListReportComments, type TimelineEntry } from "@isg/api-client";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors, type Colors } from "@/theme/theme";

const LIMIT = 100;

/** Everything that happened to a report, oldest first, with the comments in their place. */
export function ReportTimeline({ id }: { id: string }) {
  const t = tr.activity;
  const timeline = useGetReportTimeline(id, { limit: LIMIT });
  const comments = useListReportComments(id, { limit: LIMIT });
  const bodies = new Map((comments.data?.data.items ?? []).map((c) => [c.id, c.body]));

  if (timeline.isPending) {
    return <AppText color="textMuted">{tr.lists.loading}</AppText>;
  }
  if (timeline.isError) {
    return <AppText color="danger">{t.loadError}</AppText>;
  }
  const entries = timeline.data.data.items ?? [];
  if (entries.length === 0) {
    return <AppText color="textMuted">{t.empty}</AppText>;
  }
  return (
    <View style={styles.list}>
      {entries.map((entry) => (
        <Entry
          key={entry.id}
          entry={entry}
          comment={
            entry.eventType === "COMMENT"
              ? (bodies.get(entry.details?.commentId) ?? t.commentMissing)
              : undefined
          }
        />
      ))}
    </View>
  );
}

const tone = (type: string, colors: Colors) => {
  const action = type.replace(/^(REPORT|WORK_ORDER)_/, "");
  if (type.startsWith("SLA_")) return "#d97706";
  if (action === "REJECT" || action === "CANCEL") return colors.danger;
  if (action === "CLOSE" || action === "VERIFY") return "#059669";
  return colors.primary;
};

function Entry({ entry, comment }: { entry: TimelineEntry; comment?: string }) {
  const colors = useColors();
  const t = tr.activity;
  const type = entry.eventType ?? "";
  const details = entry.details ?? {};
  const note = comment ?? details.reason ?? details.resolutionNote ?? details.note;
  const who = [entry.actorName ?? t.system, dateTime(entry.occurredAt)].filter(Boolean).join(" · ");
  return (
    <View style={styles.entry}>
      <View style={[styles.dot, { backgroundColor: tone(type, colors) }]} />
      <View accessible style={styles.texts}>
        <AppText variant="label">{t.events[type] ?? type}</AppText>
        <AppText variant="caption" color="textMuted">
          {who}
        </AppText>
        {details.woNo ? (
          <AppText variant="caption" color="textMuted">
            {details.woNo}
          </AppText>
        ) : null}
        {note ? (
          <View style={[styles.note, { backgroundColor: colors.secondary }]}>
            <AppText variant="caption">{note}</AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.lg },
  entry: { flexDirection: "row", gap: spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  texts: { flex: 1, gap: 2 },
  note: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
});
