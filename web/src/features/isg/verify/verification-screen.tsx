"use client";

import {
  ApiError,
  getPrintClosureFormUrl,
  useGetReport,
  useGetWorkOrder,
  useListCatalogUnits,
  type AttachmentInfo,
} from "@isg/api-client";
import { ArrowLeft, ArrowRight, History, ShieldAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { use, type ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";

import { PriorityChip, WorkOrderStatusChip } from "../components/chips";
import { MediaGallery } from "../components/media-gallery";
import { Timeline } from "@/features/activity/timeline";
import { DownloadButton } from "@/features/analytics/download";

import { VerifyActions } from "./verify-actions";

const photos = (items?: AttachmentInfo[]) => (items ?? []).filter((a) => a.kind === "PHOTO");

/** A finished repair with the hazard before and the result after, side by side (UAT-06). */
export function VerificationScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations("isg.verify");
  const format = useFormatter();
  const { data, isPending, error, isFetching, refetch } = useGetWorkOrder(id);
  const workOrder = data?.data;
  const origin = workOrder?.reports?.find((r) => r.linkType === "ORIGIN")?.reportId;
  const report = useGetReport(origin ?? "", { query: { enabled: Boolean(origin) } });
  const units = useListCatalogUnits({ query: { staleTime: 10 * 60_000 } });

  const back = (
    <Link
      href="/isg/dogrulama"
      className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t("back")}
    </Link>
  );

  if (isPending) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-5 lg:grid-cols-2" aria-hidden>
        <div className="h-80 animate-pulse rounded-[28px] bg-foreground/5" />
        <div className="h-80 animate-pulse rounded-[28px] bg-foreground/5" />
      </div>
    );
  }
  if (error || !workOrder?.id) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        {back}
        {error instanceof ApiError && error.status === 404 ? (
          <p className="text-muted-foreground">{t("notFound")}</p>
        ) : (
          <LoadError
            message={t("loadError")}
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        )}
      </div>
    );
  }

  const target = { ...workOrder, id: workOrder.id };
  const when = (iso?: string) =>
    iso ? format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" }) : "—";
  const unit = units.data?.data.find((u) => u.id === workOrder.unitId)?.name;
  const before = photos(report.data?.data.attachments);
  const after = photos(workOrder.evidence);
  const open = workOrder.status !== "CLOSED" && workOrder.status !== "CANCELLED";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      {back}
      <header className="flex animate-rise-in flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-2xl font-semibold tracking-tight">{workOrder.woNo}</h1>
          <PriorityChip priority={workOrder.priority} />
          <WorkOrderStatusChip status={workOrder.status} />
          <DownloadButton
            kind="pdf"
            label={t("closureForm")}
            path={getPrintClosureFormUrl(id)}
            fallbackName={`${workOrder.woNo}-kapanis-formu.pdf`}
            className="sm:ml-auto"
          />
        </div>
        <p className="text-lg font-medium">{workOrder.title}</p>
        <p className="text-sm text-muted-foreground">
          {[unit, t("resolvedAt", { at: when(workOrder.resolvedAt) })].filter(Boolean).join(" · ")}
          {workOrder.reopenCount ? ` · ${t("reopened", { count: workOrder.reopenCount })}` : ""}
        </p>
      </header>

      <section
        aria-label={t("compare")}
        className="grid animate-rise-in items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]"
      >
        <Side title={t("before")} tone="before">
          {report.isPending && origin ? (
            <div className="h-40 animate-pulse rounded-2xl bg-foreground/5" aria-hidden />
          ) : (
            <MediaGallery items={before} label={t("before")} className="sm:grid-cols-3" />
          )}
          {report.data?.data.description ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {report.data.data.description}
            </p>
          ) : null}
        </Side>
        <ArrowRight
          className="hidden size-6 self-center text-muted-foreground md:block"
          aria-hidden
        />
        <Side title={t("after")} tone="after">
          <MediaGallery items={after} label={t("after")} className="sm:grid-cols-3" />
          {workOrder.resolutionNote ? (
            <p className="text-sm leading-relaxed">{workOrder.resolutionNote}</p>
          ) : null}
        </Side>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <GlassCard className="flex flex-col gap-3 rounded-[28px] p-5 sm:p-6">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <History className="size-4 text-primary-text" aria-hidden />
            {t("history")}
          </h2>
          {workOrder.interimMeasure ? (
            <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-3.5 py-3 text-sm">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              <span>
                <span className="font-semibold">{t("interim")}:</span> {workOrder.interimMeasure}
              </span>
            </p>
          ) : null}
          <Timeline subject="workOrder" id={workOrder.id} />
        </GlassCard>

        <GlassCard className="flex flex-col gap-4 rounded-[28px] p-5 sm:p-6 lg:sticky lg:top-6">
          <h2 className="font-semibold">{t("decide")}</h2>
          {workOrder.status === "RESOLVED" ? (
            <VerifyActions workOrder={target} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {open ? t("notResolved") : t("finished", { at: when(workOrder.closedAt) })}
            </p>
          )}
        </GlassCard>
      </div>
    </div>
  );
}

function Side({
  title,
  tone,
  children,
}: {
  title: string;
  tone: "before" | "after";
  children: ReactNode;
}) {
  return (
    <GlassCard className="flex flex-col gap-3 rounded-[28px] p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <span
          className={
            tone === "before"
              ? "size-2.5 rounded-full bg-destructive"
              : "size-2.5 rounded-full bg-emerald-500"
          }
          aria-hidden
        />
        {title}
      </h2>
      {children}
    </GlassCard>
  );
}
