"use client";

import { useListCatalogUnits, useSearchWorkOrders } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { AlarmClock, BadgeCheck, ChevronRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useMemo, useState } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { cn } from "@/lib/utils";

import { PriorityChip } from "../components/chips";

const PAGE = 20;

/** Repairs that units marked done and that wait for an OHS specialist to check (UAT-06). */
export function VerificationList() {
  const t = useTranslations("isg.verify");
  const format = useFormatter();
  const [size, setSize] = useState(PAGE);
  const result = useSearchWorkOrders(
    { status: ["RESOLVED"], sort: ["resolutionDueAt,asc"], page: 0, size },
    { query: { placeholderData: keepPreviousData, refetchInterval: 60_000 } },
  );
  const units = useListCatalogUnits({ query: { staleTime: 10 * 60_000 } });
  const unitName = useMemo(
    () => new Map((units.data?.data ?? []).map((u) => [u.id, u.name])),
    [units.data],
  );
  const page = result.data?.data;
  const items = page?.content ?? [];
  const total = page?.totalElements ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {result.data ? t("count", { count: total }) : " "}
        </p>
      </header>

      {result.isError ? (
        <LoadError
          message={t("loadError")}
          onRetry={() => void result.refetch()}
          retrying={result.isFetching}
        />
      ) : null}

      {result.isPending ? (
        <div className="flex flex-col gap-3" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-[22px] bg-foreground/5" />
          ))}
        </div>
      ) : result.isError && items.length === 0 ? null : items.length === 0 ? (
        <GlassCard className="flex animate-rise-in flex-col items-center gap-4 rounded-[28px] p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <BadgeCheck className="size-7" aria-hidden />
          </span>
          <p className="text-muted-foreground">{t("empty")}</p>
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
                href={`/isg/dogrulama/${wo.id}`}
                className="group block rounded-[22px] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                <GlassCard className="flex items-center gap-4 rounded-[22px] p-4 transition-transform duration-300 group-hover:-translate-y-0.5 sm:p-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {wo.woNo}
                      </span>
                      <PriorityChip priority={wo.priority} />
                    </div>
                    <p className="line-clamp-2 font-medium">{wo.title}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {wo.unitId && unitName.get(wo.unitId) ? (
                        <span>{unitName.get(wo.unitId)}</span>
                      ) : null}
                      {wo.resolutionDueAt ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1",
                            wo.overdue && "font-semibold text-destructive",
                          )}
                        >
                          <AlarmClock className="size-3.5" aria-hidden />
                          {t(wo.overdue ? "overdue" : "due", {
                            at: format.dateTime(new Date(wo.resolutionDueAt), {
                              dateStyle: "medium",
                              timeStyle: "short",
                            }),
                          })}
                        </span>
                      ) : null}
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
