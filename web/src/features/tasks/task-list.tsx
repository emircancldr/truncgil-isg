"use client";

import { useGetMe, useSearchWorkOrders } from "@isg/api-client";
import { TASK_SORT, TASK_TABS, type TaskTab } from "@isg/api-client/workorder";
import { keepPreviousData } from "@tanstack/react-query";
import { ChevronRight, ClipboardCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { PriorityChip, WorkOrderStatusChip } from "@/features/isg/components/chips";

import { DueLabel } from "./due-label";

const PAGE = 20;

/**
 * The work assigned to the signed-in person (UAT-05): what to do now, most urgent first, and
 * what they finished. A unit manager sees here only the work they hold themselves.
 */
export function TaskList() {
  const t = useTranslations("tasks.list");
  const [tab, setTab] = useState<TaskTab>("active");
  const [size, setSize] = useState(PAGE);
  const me = useGetMe({ query: { staleTime: 5 * 60_000 } });
  const meId = me.data?.data.id;
  const result = useSearchWorkOrders(
    { status: TASK_TABS[tab], assigneeId: meId, sort: [TASK_SORT[tab]], page: 0, size },
    {
      query: {
        enabled: Boolean(meId),
        placeholderData: keepPreviousData,
        refetchInterval: 60_000,
      },
    },
  );
  const page = result.data?.data;
  const items = page?.content ?? [];
  const total = page?.totalElements ?? 0;
  const failed = result.isError || me.isError;
  // A failed "me" leaves the list waiting for an id it will never get: that is not loading.
  const loading = !failed && (result.isPending || me.isPending);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="flex animate-rise-in flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <GlassTabs<TaskTab>
          aria-label={t("status")}
          value={tab}
          onValueChange={(next) => {
            setTab(next);
            setSize(PAGE);
          }}
          size="md"
          className="w-full sm:w-fit [&>*]:flex-1"
          options={[
            { value: "active", label: t("tabs.active") },
            { value: "done", label: t("tabs.done") },
          ]}
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {page ? t("count", { count: total }) : " "}
        </p>
      </header>

      {failed ? (
        <LoadError
          message={t("loadError")}
          onRetry={() => void (me.isError ? me.refetch() : result.refetch())}
          retrying={me.isFetching || result.isFetching}
        />
      ) : null}

      {loading ? (
        <div className="flex flex-col gap-3" aria-hidden>
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-[22px] bg-foreground/5" />
          ))}
        </div>
      ) : failed && items.length === 0 ? null : items.length === 0 ? (
        <GlassCard className="flex animate-rise-in flex-col items-center gap-4 rounded-[28px] p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <ClipboardCheck className="size-7" aria-hidden />
          </span>
          <p className="text-muted-foreground">{t(`empty.${tab}`)}</p>
        </GlassCard>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((wo, i) => (
            <li
              key={wo.id}
              className="animate-rise-in"
              style={{ animationDelay: `${Math.min(i, 10) * 0.04}s` }}
            >
              <Link
                href={`/gorevlerim/${wo.id}`}
                className="group block rounded-[22px] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                <GlassCard className="flex items-center gap-4 rounded-[22px] p-4 transition-transform duration-300 group-hover:-translate-y-0.5 sm:p-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {wo.woNo}
                      </span>
                      <PriorityChip priority={wo.priority} />
                      <WorkOrderStatusChip status={wo.status} />
                    </div>
                    <p className="line-clamp-2 font-medium">{wo.title}</p>
                    <p className="text-xs text-muted-foreground">
                      <DueLabel
                        status={wo.status}
                        responseDueAt={wo.responseDueAt}
                        resolutionDueAt={wo.resolutionDueAt}
                        overdue={wo.overdue && tab === "active"}
                      />
                    </p>
                  </div>
                  <ChevronRight
                    className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary-text"
                    aria-hidden
                  />
                </GlassCard>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {items.length < total ? (
        <GlassButton
          type="button"
          size="md"
          onClick={() => setSize(size + PAGE)}
          className="self-center"
        >
          {t("loadMore")}
        </GlassButton>
      ) : null}
    </div>
  );
}
