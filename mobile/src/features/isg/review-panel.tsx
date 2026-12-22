import {
  convertReport,
  linkReport,
  rejectReport,
  reviewReport,
  type ReportDetail,
} from "@isg/api-client";
import { router } from "expo-router";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FormAlert } from "@/components/form-alert";
import { ifMatch } from "@/features/tasks/command";
import { useCommand } from "@/features/tasks/use-command";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";

import { reportKeys } from "./keys";
import { TriageActions } from "./triage-actions";

type Props = { report: ReportDetail & { id: string } };

/** What can be done with the report now, or what was decided. */
export function ReviewPanel({ report }: Props) {
  const t = tr.isg.review;
  const command = useCommand(reportKeys(report.id));
  const headers = () => ({ headers: ifMatch(report.version) });
  const linked = report.context?.workOrder;
  const work = linked
    ? [linked.woNo, tr.workOrderStatus[linked.status ?? ""]].filter(Boolean).join(" · ")
    : null;

  let title;
  let body;
  switch (report.status) {
    case "SUBMITTED":
      title = t.newTitle;
      body = (
        <>
          <AppText color="textMuted">{t.newBody}</AppText>
          <Button
            label={t.start}
            icon="eye"
            busy={command.pending}
            onPress={() => void command.run(() => reviewReport(report.id, headers()))}
          />
        </>
      );
      break;
    case "UNDER_REVIEW":
      title = t.reviewTitle;
      body = (
        <>
          <AppText color="textMuted">{t.reviewBody(dateTime(report.reviewedAt))}</AppText>
          <TriageActions
            report={report}
            busy={command.pending}
            onConvert={(body) => void command.run(() => convertReport(report.id, body, headers()))}
            onReject={(reason) =>
              void command.run(() => rejectReport(report.id, { reason }, headers()))
            }
            onLink={(workOrderId) =>
              void command.run(() => linkReport(report.id, { workOrderId }, headers()))
            }
          />
        </>
      );
      break;
    case "CONVERTED":
    case "DUPLICATE": {
      const converted = report.status === "CONVERTED";
      title = converted ? t.convertedTitle : t.linkedTitle;
      body = (
        <>
          {work ? <AppText variant="label">{work}</AppText> : null}
          {linked?.id && linked.status === "RESOLVED" ? (
            <Button
              label={tr.isg.verify.open}
              icon="checkmark-done"
              variant="secondary"
              onPress={() =>
                router.navigate({ pathname: "/dogrulama/[id]", params: { id: linked.id! } })
              }
            />
          ) : null}
          <AppText color="textMuted">{converted ? t.convertedBody : t.linkedBody}</AppText>
        </>
      );
      break;
    }
    case "REJECTED":
      title = t.rejectedTitle;
      body = <AppText>{report.rejectionReason}</AppText>;
      break;
    case "CLOSED":
      title = t.closedTitle;
      body = report.closure ? (
        <>
          <AppText color="textMuted">
            {[report.closure.woNo, dateTime(report.closure.closedAt)].filter(Boolean).join(" · ")}
          </AppText>
          {report.closure.resolutionNote ? (
            <AppText>{report.closure.resolutionNote}</AppText>
          ) : null}
        </>
      ) : null;
      break;
    default:
      return null;
  }

  return (
    <Card>
      <AppText variant="heading">{title}</AppText>
      <FormAlert message={command.problem} />
      {body}
    </Card>
  );
}
