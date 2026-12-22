import {
  getSearchReportsQueryKey,
  searchReports,
  type ReportSummary,
  type SearchReportsParams,
} from "@isg/api-client";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { RecordList, type Row } from "@/features/lists/record-list";
import { reportRow } from "@/features/lists/rows";
import { timeAgo } from "@/lib/format";
import { tr } from "@/messages/tr";

const WAITING: SearchReportsParams = {
  status: ["SUBMITTED", "UNDER_REVIEW"],
  sort: ["createdAt,asc"],
  size: 20,
};

function queueRow(report: ReportSummary): Row {
  const row = reportRow(report);
  const type = report.type ? tr.report.types[report.type].label : undefined;
  return {
    ...row,
    subtitle: [report.reportNo, type, report.locationName].filter(Boolean).join(" · "),
    note: report.createdAt ? tr.isg.queue.reportedAgo(timeAgo(report.createdAt)) : undefined,
  };
}

type Props = { header: ReactNode; onOpen: (id: string) => void };

/** Reports waiting for a decision, the longest waiting on top; more load while scrolling. */
export function ReviewQueue({ header, onOpen }: Props) {
  const query = useInfiniteQuery({
    queryKey: [...getSearchReportsQueryKey(WAITING), "pages"],
    queryFn: ({ pageParam, signal }) => searchReports({ ...WAITING, page: pageParam }, { signal }),
    initialPageParam: 0,
    getNextPageParam: ({ data }) =>
      (data.page ?? 0) + 1 < (data.totalPages ?? 0) ? (data.page ?? 0) + 1 : undefined,
    refetchInterval: 60_000,
  });
  const pages = query.data?.pages;
  return (
    <RecordList
      title={tr.tabs.review}
      emptyText={tr.lists.reviewEmpty}
      header={header}
      rows={pages?.flatMap((page) => page.data.content ?? []).map(queueRow)}
      total={pages?.[0]?.data.totalElements ?? 0}
      query={query}
      onOpen={onOpen}
      more={{
        has: query.hasNextPage,
        loading: query.isFetchingNextPage,
        load: () => void query.fetchNextPage(),
      }}
    />
  );
}
