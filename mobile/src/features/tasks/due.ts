import type { WorkOrderSummary } from "@isg/api-client";
import { responsePending } from "@isg/api-client/workorder";

import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";

type Dated = Pick<WorkOrderSummary, "status" | "responseDueAt" | "resolutionDueAt" | "overdue">;

/** The deadline that matters now, and whether it has passed; nothing once the work is done. */
export function dueNote(order: Dated): { note?: string; urgent?: boolean } {
  const t = tr.tasks.due;
  const response = responsePending(order.status);
  const due = response ? order.responseDueAt : order.resolutionDueAt;
  const open = ["OPEN", "ASSIGNED", "IN_PROGRESS", "ON_HOLD"].includes(order.status ?? "");
  if (!due || !open) {
    return {};
  }
  const at = dateTime(due);
  if (order.overdue) {
    return { note: t.overdue(at), urgent: true };
  }
  return { note: response ? t.response(at) : t.resolution(at) };
}
