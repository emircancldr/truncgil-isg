import type { NotificationView } from "@isg/api-client";

import type { Area } from "@/features/auth/stage";

export type Target = { kind: "report" | "review" | "task" | "verify"; id: string };

/**
 * The screen a notification opens in the app. News about a report opens the report, for an OHS
 * specialist on the review screen unless it is the outcome of their own report; news about a
 * work order opens verification for the specialist and the task for unit staff. Anything else
 * is only marked read.
 */
export function notificationTarget(n: NotificationView, area: Area): Target | null {
  const aboutReport = n.type?.startsWith("REPORT_") || !n.workOrderId;
  if (aboutReport) {
    const outcome = n.type === "REPORT_REJECTED" || n.type === "REPORT_CLOSED";
    const kind = area === "isg" && !outcome ? "review" : "report";
    return n.reportId ? { kind, id: n.reportId } : null;
  }
  if (!n.workOrderId || area === "employee") {
    return null;
  }
  return { kind: area === "isg" ? "verify" : "task", id: n.workOrderId };
}
