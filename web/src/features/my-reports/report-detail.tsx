"use client";

import { ApiError, useGetReport, type AttachmentInfo } from "@isg/api-client";
import { ArrowLeft, BadgeCheck, History, MapPin, Play } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import Link from "next/link";
import { use } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { Timeline } from "@/features/activity/timeline";

import { StatusChip } from "./status-chip";

const LocationMap = dynamic(() => import("@/features/report/components/location-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-foreground/5" />,
});

/** One of the user's reports: what was sent, where, and how it was resolved once closed. */
export function ReportDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations();
  const format = useFormatter();
  const { data, isPending, error, isFetching, refetch } = useGetReport(id);
  const report = data?.data;

  const back = (
    <Link
      href="/bildirimlerim"
      className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t("myReports.detail.back")}
    </Link>
  );

  if (isPending) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4" aria-hidden>
        <div className="h-8 w-48 animate-pulse rounded-lg bg-foreground/10" />
        <div className="h-64 animate-pulse rounded-[28px] bg-foreground/5" />
      </div>
    );
  }
  if (error || !report) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        {back}
        {error instanceof ApiError && error.status === 404 ? (
          <p className="text-muted-foreground">{t("myReports.detail.notFound")}</p>
        ) : (
          <LoadError
            message={t("myReports.loadError")}
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        )}
      </div>
    );
  }

  const coordinates = report.position?.coordinates;
  const when = (iso?: string) =>
    iso ? format.dateTime(new Date(iso), { dateStyle: "long", timeStyle: "short" }) : "";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      {back}
      <header className="flex animate-rise-in flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-2xl font-semibold tracking-tight">{report.reportNo}</h1>
          <StatusChip status={report.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {t(`report.types.${report.type}.label`)} · {t("myReports.detail.reported")}:{" "}
          {when(report.createdAt)}
        </p>
      </header>

      {report.closure ? (
        <GlassCard className="animate-rise-in rounded-[28px] border-emerald-500/30 p-5 sm:p-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <BadgeCheck className="size-5" aria-hidden />
              </span>
              <div>
                <h2 className="font-semibold">{t("myReports.detail.closure")}</h2>
                <p className="text-xs text-muted-foreground">
                  {t("myReports.detail.workOrder")} {report.closure.woNo} ·{" "}
                  {t("myReports.detail.closedAt")}: {when(report.closure.closedAt)}
                </p>
              </div>
            </div>
            {report.closure.resolutionNote ? (
              <p className="leading-relaxed">{report.closure.resolutionNote}</p>
            ) : null}
            {report.closure.photos?.length ? (
              <MediaGrid items={report.closure.photos} />
            ) : (
              <p className="text-sm text-muted-foreground">{t("myReports.detail.noPhotos")}</p>
            )}
          </div>
        </GlassCard>
      ) : null}

      {report.status === "REJECTED" && report.rejectionReason ? (
        <div className="rounded-[22px] border border-border/70 bg-card/60 p-4 backdrop-blur">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {t("myReports.detail.rejected")}
          </p>
          <p className="mt-1">{report.rejectionReason}</p>
        </div>
      ) : null}

      <GlassCard className="flex animate-rise-in flex-col gap-5 rounded-[28px] p-5 [animation-delay:80ms] sm:p-6">
        <p className="leading-relaxed whitespace-pre-line">{report.description}</p>
        {report.attachments?.length ? (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold">{t("myReports.detail.media")}</h2>
            <MediaGrid items={report.attachments} />
          </section>
        ) : null}
        {coordinates ? (
          <section className="flex flex-col gap-2.5">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold">
              <MapPin className="size-4 text-primary-text" aria-hidden />
              {t("myReports.detail.location")}
            </h2>
            <div className="h-56 overflow-hidden rounded-[20px] ring-1 ring-border/70">
              <LocationMap
                sites={[]}
                position={[coordinates[0], coordinates[1]]}
                readOnly
                label={t("myReports.detail.location")}
              />
            </div>
            {report.locationNote ? (
              <p className="text-sm text-muted-foreground">
                {t("myReports.detail.locationNote")}: {report.locationNote}
              </p>
            ) : null}
          </section>
        ) : null}
      </GlassCard>

      <GlassCard className="flex animate-rise-in flex-col gap-4 rounded-[28px] p-5 [animation-delay:120ms] sm:p-6">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          <History className="size-4 text-primary-text" aria-hidden />
          {t("activity.title")}
        </h2>
        <Timeline subject="report" id={report.id ?? id} />
      </GlassCard>
    </div>
  );
}

function MediaGrid({ items }: { items: AttachmentInfo[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
      {items.map((item) => (
        <li
          key={item.id}
          className="relative aspect-square overflow-hidden rounded-2xl bg-muted ring-1 ring-border/60"
        >
          <a href={item.url} target="_blank" rel="noreferrer" className="group block size-full">
            {item.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed storage URL
              <img
                src={item.thumbnailUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <span className="grid size-full place-items-center bg-foreground/10">
                <Play className="size-7 text-foreground/60" aria-hidden />
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
