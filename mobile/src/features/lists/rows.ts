import type { ReportSummary, WorkOrderSummary } from "@isg/api-client";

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
  subtitle: order.woNo ?? "",
  badge: tr.workOrderStatus[order.status ?? ""],
});
