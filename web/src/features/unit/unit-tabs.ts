import type { SearchWorkOrdersStatusItem, WorkOrderSummary } from "@isg/api-client";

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
export function startsPending(status: WorkOrderSummary["status"]): boolean {
  return status === "OPEN" || status === "ASSIGNED";
}

export function sortFor(tab: UnitTab): string {
  return tab === "waiting" || tab === "assigned" ? "responseDueAt,asc" : "resolutionDueAt,asc";
}

/** The manager can hand the work to someone, or give it back, only before it is started. */
export function canAssign(status: WorkOrderSummary["status"]): boolean {
  return status === "OPEN" || status === "ASSIGNED";
}

export const canReturn = canAssign;
