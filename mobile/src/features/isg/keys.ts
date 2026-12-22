import {
  getGetReportQueryKey,
  getGetReportTimelineQueryKey,
  getSearchReportsQueryKey,
  getSearchWorkOrdersQueryKey,
} from "@isg/api-client";

/** What a triage command changes: the report, its history, the queue and the work order lists. */
export const reportKeys = (id: string) => [
  getGetReportQueryKey(id),
  getGetReportTimelineQueryKey(id),
  getSearchReportsQueryKey(),
  getSearchWorkOrdersQueryKey(),
];
