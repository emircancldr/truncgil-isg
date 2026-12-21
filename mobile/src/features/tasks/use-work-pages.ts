import {
  getSearchWorkOrdersQueryKey,
  searchWorkOrders,
  type SearchWorkOrdersParams,
  type WorkOrderSummary,
} from "@isg/api-client";
import { useInfiniteQuery } from "@tanstack/react-query";

import type { Row } from "@/features/lists/record-list";
import { workOrderRow } from "@/features/lists/rows";

const PAGE = 20;

type Filter = Omit<SearchWorkOrdersParams, "page" | "size">;

/**
 * Work orders a page at a time, for a list that loads more while scrolling. Refreshed every
 * minute like the web lists, so a newly assigned job shows up without pulling down.
 */
export function useWorkPages(
  filter: Filter,
  enabled = true,
  toRow: (order: WorkOrderSummary) => Row = workOrderRow,
) {
  const query = useInfiniteQuery({
    queryKey: [...getSearchWorkOrdersQueryKey(filter), "pages"],
    queryFn: ({ pageParam, signal }) =>
      searchWorkOrders({ ...filter, page: pageParam, size: PAGE }, { signal }),
    initialPageParam: 0,
    getNextPageParam: ({ data }) =>
      (data.page ?? 0) + 1 < (data.totalPages ?? 0) ? (data.page ?? 0) + 1 : undefined,
    enabled,
    refetchInterval: 60_000,
  });
  const pages = query.data?.pages;
  return {
    query,
    rows: pages?.flatMap((page) => page.data.content ?? []).map(toRow),
    total: pages?.[0]?.data.totalElements ?? 0,
    more: {
      has: query.hasNextPage,
      loading: query.isFetchingNextPage,
      load: () => void query.fetchNextPage(),
    },
  };
}
