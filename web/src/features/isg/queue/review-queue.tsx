"use client";

import { useSearchReports, type ReportSummary } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox, Paperclip } from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { StatusChip } from "@/features/my-reports/status-chip";
import { cn } from "@/lib/utils";

import {
  PAGE_SIZE,
  readFilters,
  toSearchParams,
  writeFilters,
  type QueueFilters,
} from "./queue-filters";
import { QueueToolbar } from "./queue-toolbar";
import { WaitingTime } from "./waiting-time";

const features = tableFeatures({ rowSortingFeature, rowPaginationFeature });
const helper = createColumnHelper<typeof features, ReportSummary>();
const noRows: ReportSummary[] = [];

/** Column widths and the columns that small screens leave out. */
const CELL: Record<string, string> = {
  report: "min-w-64",
  type: "hidden whitespace-nowrap lg:table-cell",
  place: "hidden md:table-cell",
  reporter: "hidden whitespace-nowrap xl:table-cell",
  createdAt: "whitespace-nowrap",
  status: "whitespace-nowrap",
};

const resolve = <T,>(updater: Updater<T>, current: T): T =>
  typeof updater === "function" ? (updater as (old: T) => T)(current) : updater;

/** Reports waiting for OHS triage (UAT-04), longest waiting first, filtered on the server. */
export function ReviewQueue() {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams)), [searchParams]);

  // Set once a report is opened. The list stays on screen until the report's page is ready, and
  // a search typed just before would otherwise send the user back to the list.
  const leaving = useRef(false);

  const update = useCallback(
    (next: Partial<QueueFilters>) => {
      if (leaving.current) return;
      // Any filter other than the page starts again on the first page.
      const merged = { ...filters, page: 0, ...next };
      const query = writeFilters(merged);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  const result = useSearchReports(toSearchParams(filters), {
    query: { placeholderData: keepPreviousData, refetchInterval: 60_000 },
  });
  const page = result.data?.data;

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("reportNo", {
          id: "report",
          header: () => t("isg.queue.columns.report"),
          enableSorting: false,
          cell: ({ row }) => (
            <div className="flex min-w-0 flex-col gap-1">
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                {row.original.reportNo}
              </span>
              <span className="line-clamp-2 font-medium">{row.original.excerpt}</span>
              {row.original.attachmentCount ? (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Paperclip className="size-3" aria-hidden />
                  {t("myReports.attachments", { count: row.original.attachmentCount })}
                </span>
              ) : null}
            </div>
          ),
        }),
        helper.accessor("type", {
          header: () => t("isg.queue.columns.type"),
          enableSorting: false,
          cell: ({ getValue }) => t(`report.types.${getValue()}.label`),
        }),
        helper.accessor("locationName", {
          id: "place",
          header: () => t("isg.queue.columns.place"),
          enableSorting: false,
          cell: ({ getValue }) => getValue() ?? <span className="text-muted-foreground">—</span>,
        }),
        helper.accessor("reporterName", {
          id: "reporter",
          header: () => t("isg.queue.columns.reporter"),
          enableSorting: false,
        }),
        helper.accessor("createdAt", {
          header: () => t("isg.queue.columns.waiting"),
          cell: ({ getValue }) => <WaitingTime createdAt={getValue()} />,
        }),
        helper.accessor("status", {
          header: () => t("isg.queue.columns.status"),
          enableSorting: false,
          cell: ({ getValue }) => <StatusChip status={getValue()} />,
        }),
      ]),
    [t],
  );

  const sorting: SortingState = [{ id: "createdAt", desc: filters.newestFirst }];
  const pagination: PaginationState = { pageIndex: filters.page, pageSize: PAGE_SIZE };
  const table = useTable({
    features,
    columns,
    data: page?.content ?? noRows,
    getRowId: (row) => row.id ?? "",
    rowCount: page?.totalElements ?? 0,
    state: { sorting, pagination },
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    onSortingChange: (updater) =>
      update({ newestFirst: resolve(updater, sorting)[0]?.desc ?? false }),
    onPaginationChange: (updater) => update({ page: resolve(updater, pagination).pageIndex }),
  });

  const total = page?.totalElements ?? 0;
  const open = (id?: string) => {
    if (!id) return;
    leaving.current = true;
    router.push(`/isg/degerlendirme/${id}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex animate-rise-in flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("isg.queue.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {result.data ? t("isg.queue.count", { count: total }) : " "}
          </p>
        </div>
      </header>

      <QueueToolbar filters={filters} onChange={update} />

      {result.isError ? (
        <LoadError
          message={t("isg.queue.loadError")}
          onRetry={() => void result.refetch()}
          retrying={result.isFetching}
        />
      ) : null}

      <GlassCard className="animate-rise-in overflow-hidden rounded-[28px] p-0 [animation-delay:80ms]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id} className="border-b border-border/70 text-left">
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined
                        }
                        className={cn(
                          "px-4 py-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase",
                          CELL[header.column.id],
                        )}
                      >
                        {header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 uppercase hover:text-foreground"
                            title={t(
                              sorted === "asc" ? "isg.queue.sortNewest" : "isg.queue.sortOldest",
                            )}
                          >
                            <table.FlexRender header={header} />
                            {sorted === "asc" ? (
                              <ArrowUp className="size-3.5" aria-hidden />
                            ) : (
                              <ArrowDown className="size-3.5" aria-hidden />
                            )}
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className={cn(result.isPlaceholderData && "opacity-60 transition-opacity")}>
              {result.isPending
                ? Array.from({ length: 6 }, (_, i) => (
                    <tr key={i} className="border-b border-border/40 last:border-0">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="h-10 animate-pulse rounded-xl bg-foreground/5" />
                      </td>
                    </tr>
                  ))
                : table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => open(row.original.id)}
                      className="group cursor-pointer border-b border-border/40 transition-colors last:border-0 hover:bg-primary/5"
                    >
                      {row.getAllCells().map((cell) => (
                        <td
                          key={cell.id}
                          className={cn("px-4 py-3 align-top", CELL[cell.column.id])}
                        >
                          {cell.column.id === "report" ? (
                            <a
                              href={`/isg/degerlendirme/${row.original.id}`}
                              onClick={(e) => {
                                e.preventDefault();
                                open(row.original.id);
                              }}
                              className="block rounded-lg focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
                            >
                              <table.FlexRender cell={cell} />
                            </a>
                          ) : (
                            <table.FlexRender cell={cell} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {/* "All done" must not stand in for a list that did not load. */}
        {!result.isPending && !result.isError && total === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
              <Inbox className="size-7" aria-hidden />
            </span>
            <p className="text-muted-foreground">
              {filters.view === "waiting" && !filters.q
                ? t("isg.queue.allDone")
                : t("isg.queue.empty")}
            </p>
          </div>
        ) : null}
      </GlassCard>

      {table.getPageCount() > 1 ? (
        <nav className="flex items-center justify-center gap-3" aria-label={t("isg.queue.pages")}>
          <GlassButton
            type="button"
            size="md"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            icon={<ChevronLeft aria-hidden />}
            aria-label={t("isg.queue.previous")}
          />
          <span className="text-sm text-muted-foreground tabular-nums">
            {t("isg.queue.page", { page: filters.page + 1, pages: table.getPageCount() })}
          </span>
          <GlassButton
            type="button"
            size="md"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            icon={<ChevronRight aria-hidden />}
            aria-label={t("isg.queue.next")}
          />
        </nav>
      ) : null}
    </div>
  );
}
