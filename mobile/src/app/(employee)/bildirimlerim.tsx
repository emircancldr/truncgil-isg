import { getListMyReportsQueryKey, listMyReports } from "@isg/api-client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";

import { RecordList } from "@/features/lists/record-list";
import { reportRow } from "@/features/lists/rows";
import { PendingReports } from "@/features/report/queue/pending-reports";
import { tr } from "@/messages/tr";

const PAGE = 20;

/** The user's reports, newest first; the next ones load while scrolling down. */
export default function MyReportsScreen() {
  const query = useInfiniteQuery({
    queryKey: [...getListMyReportsQueryKey(), "pages"],
    queryFn: ({ pageParam, signal }) => listMyReports({ page: pageParam, size: PAGE }, { signal }),
    initialPageParam: 0,
    getNextPageParam: ({ data }) =>
      (data.page ?? 0) + 1 < (data.totalPages ?? 0) ? (data.page ?? 0) + 1 : undefined,
  });
  const pages = query.data?.pages;
  return (
    <RecordList
      title={tr.tabs.myReports}
      emptyText={tr.lists.myReportsEmpty}
      header={<PendingReports />}
      rows={pages?.flatMap((page) => page.data.content ?? []).map(reportRow)}
      total={pages?.[0]?.data.totalElements ?? 0}
      query={query}
      onOpen={(id) => router.navigate({ pathname: "/bildirim/[id]", params: { id } })}
      more={{
        has: query.hasNextPage,
        loading: query.isFetchingNextPage,
        load: () => void query.fetchNextPage(),
      }}
    />
  );
}
