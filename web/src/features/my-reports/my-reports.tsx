"use client";

import { useListMyReports } from "@isg/api-client";
import { ChevronRight, ClipboardList, Paperclip, Plus } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";

import { PendingReports } from "./pending-reports";
import { StatusChip } from "./status-chip";

const PAGE = 20;

/** The user's reports from the API, under the ones still waiting on this device. */
export function MyReports() {
  const t = useTranslations();
  const format = useFormatter();
  const [size, setSize] = useState(PAGE);
  const { data, isPending, isError, isFetching, fetchStatus, refetch } = useListMyReports(
    { page: 0, size },
    { query: { placeholderData: (previous) => previous } },
  );
  const page = data?.data;
  const reports = page?.content ?? [];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex animate-rise-in items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("myReports.title")}
        </h1>
        <GlassButton
          asChild
          size="md"
          material="tinted"
          icon={<Plus aria-hidden />}
          iconPosition="start"
          className="bg-primary text-primary-foreground"
        >
          <Link href="/bildirimler/yeni">{t("report.title")}</Link>
        </GlassButton>
      </header>

      <PendingReports />

      {isError ? (
        <LoadError
          message={t("myReports.loadError")}
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : null}

      {isPending && fetchStatus === "paused" ? (
        <p className="rounded-[22px] border border-border/70 bg-card/60 p-4 text-sm text-muted-foreground backdrop-blur">
          {t("myReports.offline")}
        </p>
      ) : isPending ? (
        <div className="flex flex-col gap-3" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-[22px] bg-foreground/5" />
          ))}
        </div>
      ) : isError && reports.length === 0 ? null : reports.length === 0 ? (
        <GlassCard className="flex animate-rise-in flex-col items-center gap-4 rounded-[28px] p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <ClipboardList className="size-7" aria-hidden />
          </span>
          <p className="text-muted-foreground">{t("myReports.empty")}</p>
          <Link
            href="/bildirimler/yeni"
            className="text-sm font-semibold text-primary-text hover:underline"
          >
            {t("myReports.emptyCta")}
          </Link>
        </GlassCard>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((report, i) => (
            <li
              key={report.id}
              className="animate-rise-in"
              style={{ animationDelay: `${Math.min(i, 10) * 0.04}s` }}
            >
              <Link
                href={`/bildirimlerim/${report.id}`}
                className="group block rounded-[22px] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                <GlassCard className="flex items-center gap-4 rounded-[22px] p-4 transition-transform duration-300 group-hover:-translate-y-0.5 sm:p-5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        {report.reportNo}
                      </span>
                      <StatusChip status={report.status} />
                    </div>
                    <p className="line-clamp-2 font-medium">{report.excerpt}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{t(`report.types.${report.type}.label`)}</span>
                      {report.locationName ? <span>· {report.locationName}</span> : null}
                      {report.createdAt ? (
                        <time dateTime={report.createdAt}>
                          ·{" "}
                          {format.dateTime(new Date(report.createdAt), {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </time>
                      ) : null}
                      {report.attachmentCount ? (
                        <span className="inline-flex items-center gap-1">
                          · <Paperclip className="size-3" aria-hidden /> {report.attachmentCount}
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

      {page && page.totalElements !== undefined && reports.length < page.totalElements ? (
        <GlassButton
          type="button"
          size="md"
          onClick={() => setSize(size + PAGE)}
          className="self-center"
        >
          {t("myReports.loadMore")}
        </GlassButton>
      ) : null}
    </div>
  );
}
