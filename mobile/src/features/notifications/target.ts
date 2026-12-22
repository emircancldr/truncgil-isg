import type { NotificationView } from "@isg/api-client";

import type { Area } from "@/features/auth/stage";

export type Target = { kind: "report" | "review" | "task"; id: string };

/**
 * The screen a notification opens in the app. News about a report opens the report, for an OHS
 * specialist on the review screen; news about a work order opens the task for unit staff.
 * Anything else is only marked read.
 */
export function notificationTarget(n: NotificationView, area: Area): Target | null {
  const aboutReport = n.type?.startsWith("REPORT_") || !n.workOrderId;
  if (aboutReport) {
    return n.reportId ? { kind: area === "isg" ? "review" : "report", id: n.reportId } : null;
  }
  return area === "unit" && n.workOrderId ? { kind: "task", id: n.workOrderId } : null;
}
