import {
  getGetReportQueryKey,
  getGetWorkOrderQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getSearchReportsQueryKey,
  getSearchWorkOrdersQueryKey,
  type WorkOrderDetail,
} from "@isg/api-client";
import type { QueryKey } from "@tanstack/react-query";

/**
 * Everything verification can change: the work order, its timeline and lists, and its reports,
 * which close with it or go back to review when it is cancelled.
 */
export function workOrderKeys(workOrder: WorkOrderDetail & { id: string }): readonly QueryKey[] {
  return [
    getGetWorkOrderQueryKey(workOrder.id),
    getGetWorkOrderTimelineQueryKey(workOrder.id),
    getSearchWorkOrdersQueryKey(),
    getSearchReportsQueryKey(),
    ...(workOrder.reports ?? []).flatMap((r) =>
      r.reportId ? [getGetReportQueryKey(r.reportId)] : [],
    ),
  ];
}
