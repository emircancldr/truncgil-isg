import type { NotificationView } from "@isg/api-client";

/**
 * The screen a notification leads to for this user. A report's news opens the OHS review for
 * a specialist and the user's own report otherwise; a work order's opens verification for a
 * specialist and the task for the unit. Null when the user has no screen for it.
 */
export function notificationHref(
  notification: NotificationView,
  permissions: readonly string[],
): string | null {
  const can = (permission: string) => permissions.includes(permission);
  const { reportId, workOrderId, type } = notification;
  const aboutReport = type?.startsWith("REPORT_") || !workOrderId;

  if (aboutReport && reportId) {
    return can("report.review") && type !== "REPORT_REJECTED" && type !== "REPORT_CLOSED"
      ? `/isg/degerlendirme/${reportId}`
      : `/bildirimlerim/${reportId}`;
  }
  if (workOrderId) {
    if (can("workorder.verify")) return `/isg/dogrulama/${workOrderId}`;
    if (can("workorder.work")) return `/gorevlerim/${workOrderId}`;
  }
  return null;
}
