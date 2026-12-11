import type { SearchWorkOrdersStatusItem } from "@isg/api-client";

export type TaskTab = "active" | "done";

/** Work in the person's hands, and work they finished (waiting for OHS, or closed). */
export const TASK_TABS: Record<TaskTab, SearchWorkOrdersStatusItem[]> = {
  active: ["ASSIGNED", "IN_PROGRESS", "ON_HOLD"],
  done: ["RESOLVED", "CLOSED"],
};

/** Active work by the deadline that comes first; finished work newest first. */
export const TASK_SORT: Record<TaskTab, string> = {
  active: "resolutionDueAt,asc",
  done: "createdAt,desc",
};

/** Until the work is started, the response deadline is the one that can be missed. */
export function responsePending(status: string | undefined): boolean {
  return status === "OPEN" || status === "ASSIGNED";
}
