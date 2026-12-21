import { useGetReport, type WorkOrderDetail } from "@isg/api-client";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badge } from "@/components/badge";
import { Card } from "@/components/card";
import { Notice } from "@/components/notice";
import { PointMap } from "@/components/point-map";
import { Timeline } from "@/features/activity/timeline";
import { MediaGrid } from "@/features/my-reports/media-grid";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import { dueNote } from "./due";
import { TaskActions } from "./task-actions";

export type Task = WorkOrderDetail & { id: string };

/**
 * What was reported, where, with the reporter's photos; what is due when; the repair once done;
 * and what happened so far. The reporter stays anonymous to the unit.
 */
export function TaskBody({ task }: { task: Task }) {
  const t = tr.tasks.task;
  const origin = task.reports?.find((r) => r.linkType === "ORIGIN")?.reportId;
  const report = useGetReport(origin ?? "", { query: { enabled: Boolean(origin) } }).data?.data;
  const due = dueNote(task);
  const status = tr.workOrderStatus[task.status ?? ""];
  const openHold = task.status === "ON_HOLD" ? task.holds?.find((h) => !h.endedAt) : undefined;
  const point = report?.position?.coordinates;
  const place = [report?.context?.locationName, report?.context?.equipmentName]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <View style={styles.section}>
        {status ? <Badge label={status} /> : null}
        <AppText variant="heading">{task.title}</AppText>
        <AppText color={due.urgent ? "danger" : "textMuted"}>
          {[tr.tasks.priority[task.priority ?? ""], due.note].filter(Boolean).join(" · ")}
        </AppText>
      </View>

      <Card>
        <AppText variant="heading">{tr.tasks.actions.title}</AppText>
        <TaskActions task={task} />
      </Card>

      <Card>
        {task.description ? <AppText>{task.description}</AppText> : null}
        {task.interimMeasure ? (
          <Notice icon="shield-half" message={`${t.interim}: ${task.interimMeasure}`} />
        ) : null}
        {openHold ? (
          <Notice
            icon="pause-circle"
            message={[
              t.onHold(tr.tasks.holdReasons[openHold.reason ?? ""] ?? ""),
              openHold.note,
              dateTime(openHold.startedAt),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        ) : null}
        {report?.description && report.description !== task.description ? (
          <Labelled label={t.reportedText}>{report.description}</Labelled>
        ) : null}
        {place ? <Labelled label={t.place}>{place}</Labelled> : null}
      </Card>

      {report?.attachments?.length ? (
        <Card>
          <AppText variant="heading">{t.reportPhotos}</AppText>
          <MediaGrid items={report.attachments} />
        </Card>
      ) : null}

      {point ? (
        <Card>
          <AppText variant="heading">{t.location}</AppText>
          <PointMap point={point} />
          {report?.locationNote ? (
            <AppText variant="caption" color="textMuted">
              {`${t.locationNote}: ${report.locationNote}`}
            </AppText>
          ) : null}
        </Card>
      ) : null}

      {task.resolutionNote || task.evidence?.length ? (
        <Card>
          <AppText variant="heading">{t.repair}</AppText>
          {task.resolutionNote ? <AppText>{task.resolutionNote}</AppText> : null}
          {task.evidence?.length ? <MediaGrid items={task.evidence} /> : null}
        </Card>
      ) : null}

      <Card>
        <AppText variant="heading">{tr.activity.title}</AppText>
        <Timeline subject="workOrder" id={task.id} />
      </Card>
    </>
  );
}

function Labelled({ label, children }: { label: string; children: string }) {
  return (
    <View style={styles.labelled}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText>{children}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  labelled: { gap: 2 },
});
