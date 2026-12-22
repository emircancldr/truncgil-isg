import type {
  SearchWorkOrdersStatusItem,
  WorkOrderSummary,
} from "../generated/model";

type Status = WorkOrderSummary["status"];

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

export type UnitTab = "waiting" | "assigned" | "active" | "review" | "returned";

/** The unit's work by where it stands, in the order a manager deals with it. */
export const UNIT_TABS: Record<UnitTab, SearchWorkOrdersStatusItem[]> = {
  waiting: ["OPEN"],
  assigned: ["ASSIGNED"],
  active: ["IN_PROGRESS", "ON_HOLD"],
  review: ["RESOLVED"],
  returned: ["RETURNED"],
};

/**
 * Until someone starts the work, the response deadline is the one that can be missed; after
 * that it is the resolution deadline. Lists sort by the one that matters.
 */
export function responsePending(status: Status | string | undefined): boolean {
  return status === "OPEN" || status === "ASSIGNED";
}

export function unitSort(tab: UnitTab): string {
  return tab === "waiting" || tab === "assigned"
    ? "responseDueAt,asc"
    : "resolutionDueAt,asc";
}

/** The manager can hand the work to someone, or give it back, only before it is started. */
export function assignable(status: Status): boolean {
  return status === "OPEN" || status === "ASSIGNED";
}

export const returnable = assignable;

/** Work orders a duplicate report may join: everything not closed or cancelled. */
export const LINKABLE_STATUSES: SearchWorkOrdersStatusItem[] = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "RETURNED",
  "RESOLVED",
];
