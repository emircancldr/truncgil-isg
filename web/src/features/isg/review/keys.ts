import {
  getGetReportQueryKey,
  getGetReportTimelineQueryKey,
  getSearchReportsQueryKey,
  getSearchWorkOrdersQueryKey,
} from "@isg/api-client";
import type { QueryKey } from "@tanstack/react-query";

/**
 * Everything a triage command can change: the report, its timeline, the queue and the work
 * order lists. Keys are prefixes, so every page and filter of a list is refreshed.
 */
export function reportKeys(id: string): readonly QueryKey[] {
  return [
    getGetReportQueryKey(id),
    getGetReportTimelineQueryKey(id),
    getSearchReportsQueryKey(),
    getSearchWorkOrdersQueryKey(),
  ];
}
