import type { NotificationView } from "@isg/api-client";

export type Target = { kind: "report" | "task"; id: string };

/**
 * The screen a notification opens in the app. News about a report opens the report; news about
 * a work order opens the task for unit staff. Anything else is only marked read.
 */
export function notificationTarget(n: NotificationView, tasks: boolean): Target | null {
  const aboutReport = n.type?.startsWith("REPORT_") || !n.workOrderId;
  if (aboutReport) {
    return n.reportId ? { kind: "report", id: n.reportId } : null;
  }
  return tasks && n.workOrderId ? { kind: "task", id: n.workOrderId } : null;
}
