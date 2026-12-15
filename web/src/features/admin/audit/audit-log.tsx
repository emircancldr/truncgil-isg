"use client";

import { getSearchAuditLogsQueryKey, searchAuditLogs, type AuditLogView } from "@isg/api-client";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { DataTable, type Column } from "@/components/data-table";
import { GlassButton } from "@/components/liquid-glass";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";

import { useDialog } from "../use-dialog";
import { AuditEntry } from "./audit-entry";
import { readFilters, toSearchParams, writeFilters, type AuditFilters } from "./audit-filters";
import { AuditToolbar } from "./audit-toolbar";
import { useAuditText } from "./use-audit-text";

const PAGE = 50;

/** Every administrative change, refused access and reading of personal data, newest first. */
export function AuditLog() {
  const t = useTranslations("admin.audit");
  const format = useFormatter();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams)), [searchParams]);
  const text = useAuditText();
  const { state, show, close } = useDialog<AuditLogView>();

  const showOnly = (next: AuditFilters) => {
    const query = writeFilters(next);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const params = toSearchParams(filters);
  const list = useInfiniteQuery({
    queryKey: [...getSearchAuditLogsQueryKey(params), "pages"],
    queryFn: ({ pageParam, signal }) =>
      searchAuditLogs({ ...params, before: pageParam, limit: PAGE }, { signal }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (last) => (last.data.nextCursor ? Number(last.data.nextCursor) : undefined),
    placeholderData: keepPreviousData,
  });
  const entries = list.data?.pages.flatMap((page) => page.data.items ?? []) ?? [];
  const byActor = entries.find((entry) => entry.actorId === filters.actorId);
  const ofRecord = entries.find((entry) => entry.entityId === filters.entityId);

  const columns: Column<AuditLogView>[] = [
    {
      id: "time",
      header: t("columns.time"),
      className: "whitespace-nowrap",
      cell: ({ occurredAt }) =>
        occurredAt
          ? format.dateTime(new Date(occurredAt), { dateStyle: "medium", timeStyle: "short" })
          : null,
    },
    {
      id: "actor",
      header: t("columns.actor"),
      className: "hidden sm:table-cell",
      cell: (entry) => text.actor(entry),
    },
    {
      id: "action",
      header: t("columns.action"),
      className: "min-w-44",
      cell: (entry) => (
        <div className="flex flex-col items-start">
          <button
            type="button"
            onClick={() => show(entry)}
            className="rounded text-left font-medium hover:text-primary-text hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            {text.action(entry.action)}
          </button>
          <span className="text-xs text-muted-foreground sm:hidden">{text.actor(entry)}</span>
          <span className="text-xs text-muted-foreground md:hidden">{text.subject(entry)}</span>
        </div>
      ),
    },
    {
      id: "record",
      header: t("columns.record"),
      className: "hidden md:table-cell",
      cell: (entry) => (
        <div className="flex flex-col">
          <span>{text.subject(entry)}</span>
          <span className="text-xs text-muted-foreground">{text.entityType(entry.entityType)}</span>
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <AuditToolbar
        filters={filters}
        onChange={(next) => showOnly({ ...filters, ...next })}
        text={text}
        actor={byActor?.actorName}
        record={ofRecord && text.subject(ofRecord)}
      />
      {list.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : (
        <DataTable
          label={t("title")}
          columns={columns}
          rows={entries}
          rowKey={(entry) => String(entry.id)}
          loading={list.isPending}
          stale={list.isPlaceholderData}
          empty={t(Object.keys(filters).length > 0 ? "noMatch" : "empty")}
        />
      )}
      {list.hasNextPage ? (
        <GlassButton
          type="button"
          size="md"
          disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
          className="self-center"
        >
          {t("older")}
        </GlassButton>
      ) : null}
      <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : close())}>
        <GlassDialogContent>
          {state ? (
            <AuditEntry
              key={state.turn}
              entry={state.content}
              text={text}
              onFilter={(next) => {
                close();
                showOnly(next);
              }}
            />
          ) : null}
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
}
