import {
  getGetReportQueryKey,
  getGetReportTimelineQueryKey,
  getGetWorkOrderMapQueryKey,
  getGetWorkOrderQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getSearchReportsQueryKey,
  getSearchWorkOrdersQueryKey,
  type WorkOrderDetail,
} from "@isg/api-client";

/** What a triage command changes: the report, its history, the queue, the work order lists and the map. */
export const reportKeys = (id: string) => [
  getGetReportQueryKey(id),
  getGetReportTimelineQueryKey(id),
  getSearchReportsQueryKey(),
  getSearchWorkOrdersQueryKey(),
  getGetWorkOrderMapQueryKey(),
];

/** What verification changes: the work order, its history, the lists, the map and its reports. */
export const verifyKeys = (workOrder: WorkOrderDetail & { id: string }) => [
  getGetWorkOrderQueryKey(workOrder.id),
  getGetWorkOrderTimelineQueryKey(workOrder.id),
  getSearchWorkOrdersQueryKey(),
  getSearchReportsQueryKey(),
  getGetWorkOrderMapQueryKey(),
  ...(workOrder.reports ?? []).flatMap((r) =>
    r.reportId ? [getGetReportQueryKey(r.reportId)] : [],
  ),
];
