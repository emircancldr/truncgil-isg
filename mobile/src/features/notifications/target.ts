import type { NotificationView } from "@isg/api-client";

/**
 * The screen a notification opens in the app. News about a report opens the report; work order
 * screens come with the unit and task views, so such a notification is only marked read.
 */
export function notificationTarget(n: NotificationView): string | null {
  const aboutReport = n.type?.startsWith("REPORT_") || !n.workOrderId;
  return aboutReport && n.reportId ? n.reportId : null;
}
