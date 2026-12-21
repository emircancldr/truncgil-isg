import type { ReportSummary, WorkOrderSummary } from "@isg/api-client";

import { dueNote } from "@/features/tasks/due";
import { tr } from "@/messages/tr";

import type { Row } from "./record-list";

export const reportRow = (report: ReportSummary): Row => ({
  id: report.id ?? "",
  title: report.excerpt ?? report.reportNo ?? "",
  subtitle: [report.reportNo, report.locationName].filter(Boolean).join(" · "),
  badge: tr.reportStatus[report.status ?? ""],
});

export const workOrderRow = (order: WorkOrderSummary): Row => ({
  id: order.id ?? "",
  title: order.title ?? order.woNo ?? "",
  subtitle: [order.woNo, tr.tasks.priority[order.priority ?? ""]].filter(Boolean).join(" · "),
  badge: tr.workOrderStatus[order.status ?? ""],
  ...dueNote(order),
});
