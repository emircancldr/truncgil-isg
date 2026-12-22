import {
  useListCatalogUnits,
  type AttachmentInfo,
  type ReportDetail,
  type WorkOrderDetail,
} from "@isg/api-client";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badge } from "@/components/badge";
import { Card } from "@/components/card";
import { Notice } from "@/components/notice";
import { Timeline } from "@/features/activity/timeline";
import { MediaGrid } from "@/features/my-reports/media-grid";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

import { VerifyActions } from "./verify-actions";

export type WorkOrder = WorkOrderDetail & { id: string };

type Props = {
  workOrder: WorkOrder;
  report?: ReportDetail;
  reportLoading: boolean;
  reportFailed: boolean;
};

const photos = (items?: AttachmentInfo[]) => (items ?? []).filter((a) => a.kind === "PHOTO");

/**
 * The hazard as reported and the result of the repair one after the other, then the decision,
 * then what happened so far.
 */
export function VerificationBody({ workOrder, report, reportLoading, reportFailed }: Props) {
  const colors = useColors();
  const t = tr.isg.verify;
  const units = useListCatalogUnits({ query: { staleTime: 10 * 60_000 } });
  const unit = units.data?.data.find((u) => u.id === workOrder.unitId)?.name;
  const status = tr.workOrderStatus[workOrder.status ?? ""];
  const open = workOrder.status !== "CLOSED" && workOrder.status !== "CANCELLED";

  return (
    <>
      <View style={styles.section}>
        {status ? <Badge label={status} /> : null}
        <AppText variant="heading">{workOrder.title}</AppText>
        <AppText color="textMuted">
          {[
            tr.tasks.priority[workOrder.priority ?? ""],
            unit,
            workOrder.resolvedAt ? t.resolvedAt(dateTime(workOrder.resolvedAt)) : null,
            workOrder.reopenCount ? t.reopened(workOrder.reopenCount) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </AppText>
      </View>

      <Card>
        <AppText variant="heading">{t.before}</AppText>
        {reportLoading ? (
          <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
        ) : reportFailed ? (
          <AppText color="danger">{tr.isg.review.loadError}</AppText>
        ) : (
          <Photos items={photos(report?.attachments)} />
        )}
        {report?.description ? <AppText color="textMuted">{report.description}</AppText> : null}
      </Card>

      <Card>
        <AppText variant="heading">{t.after}</AppText>
        <Photos items={photos(workOrder.evidence)} />
        {workOrder.resolutionNote ? <AppText>{workOrder.resolutionNote}</AppText> : null}
      </Card>

      <Card>
        <AppText variant="heading">{t.decide}</AppText>
        {workOrder.status === "RESOLVED" ? (
          <VerifyActions workOrder={workOrder} />
        ) : (
          <AppText color="textMuted">
            {open ? t.notResolved : t.finished(dateTime(workOrder.closedAt))}
          </AppText>
        )}
      </Card>

      <Card>
        <AppText variant="heading">{t.history}</AppText>
        {workOrder.interimMeasure ? (
          <Notice
            icon="shield-half"
            message={`${tr.tasks.task.interim}: ${workOrder.interimMeasure}`}
          />
        ) : null}
        <Timeline subject="workOrder" id={workOrder.id} />
      </Card>
    </>
  );
}

function Photos({ items }: { items: AttachmentInfo[] }) {
  return items.length ? (
    <MediaGrid items={items} large />
  ) : (
    <AppText color="textMuted">{tr.isg.verify.noPhotos}</AppText>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.sm } });
