import {
  getGetReportQueryKey,
  getGetReportTimelineQueryKey,
  getGetWorkOrderQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getSearchReportsQueryKey,
  getSearchWorkOrdersQueryKey,
  type WorkOrderDetail,
} from "@isg/api-client";

/** What a triage command changes: the report, its history, the queue and the work order lists. */
export const reportKeys = (id: string) => [
  getGetReportQueryKey(id),
  getGetReportTimelineQueryKey(id),
  getSearchReportsQueryKey(),
  getSearchWorkOrdersQueryKey(),
];

/** What verification changes: the work order, its history, the lists and its reports. */
export const verifyKeys = (workOrder: WorkOrderDetail & { id: string }) => [
  getGetWorkOrderQueryKey(workOrder.id),
  getGetWorkOrderTimelineQueryKey(workOrder.id),
  getSearchWorkOrdersQueryKey(),
  getSearchReportsQueryKey(),
  ...(workOrder.reports ?? []).flatMap((r) =>
    r.reportId ? [getGetReportQueryKey(r.reportId)] : [],
  ),
];
