"use client";

import {
  ApiError,
  getPrintClosureFormUrl,
  useGetMe,
  useGetReport,
  useGetWorkOrder,
  useListCatalogSites,
} from "@isg/api-client";
import { ArrowLeft, History, MapPin, PauseCircle, ShieldAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import Link from "next/link";
import { use, type ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { PriorityChip, WorkOrderStatusChip } from "@/features/isg/components/chips";
import { MediaGallery } from "@/features/isg/components/media-gallery";
import { Timeline } from "@/features/activity/timeline";
import { DownloadButton } from "@/features/analytics/download";

import { DueLabel } from "./due-label";
import { TaskActions } from "./task-actions";

const LocationMap = dynamic(() => import("@/features/report/components/location-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-foreground/5" />,
});

type Props = { params: Promise<{ id: string }> };

/**
 * One task as the person doing it sees it: what was reported, where, with the reporter's
 * photos; what is due when; the next step; and what happened so far. The reporter stays
 * anonymous to the unit.
 */
export function TaskScreen({ params }: Props) {
  const { id } = use(params);
  const t = useTranslations("tasks.task");
  const holdLabel = useTranslations("tasks.holdReasons");
  const format = useFormatter();
  const { data, isPending, error, isFetching, refetch } = useGetWorkOrder(id);
  const me = useGetMe({ query: { staleTime: 5 * 60_000 } });
  const task = data?.data;
  const origin = task?.reports?.find((r) => r.linkType === "ORIGIN")?.reportId;
  const report = useGetReport(origin ?? "", { query: { enabled: Boolean(origin) } }).data?.data;
  const sites = useListCatalogSites({ query: { staleTime: 10 * 60_000 } });

  const back = (
    <Link
      href="/gorevlerim"
      className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t("back")}
    </Link>
  );

  if (isPending) {
    return (
      <div className="mx-auto grid w-full max-w-6xl gap-5 lg:grid-cols-[1fr_22rem]" aria-hidden>
        <div className="h-96 animate-pulse rounded-[28px] bg-foreground/5" />
        <div className="h-56 animate-pulse rounded-[28px] bg-foreground/5" />
      </div>
    );
  }
  if (error || !task?.id) {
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

  const loaded = { ...task, id: task.id };
  const permissions = me.data?.data.permissions ?? [];
  const printable =
    permissions.includes("analytics.read.all") || permissions.includes("analytics.read.unit");
  const openHold = task.status === "ON_HOLD" ? task.holds?.find((h) => !h.endedAt) : undefined;
  const place = [
    report?.context?.siteName,
    report?.context?.locationName,
    report?.context?.equipmentName,
  ]
    .filter(Boolean)
    .join(" · ");
  const coordinates = report?.position?.coordinates;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      {back}
      <header className="flex animate-rise-in flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-sm font-semibold text-muted-foreground">{task.woNo}</span>
          <PriorityChip priority={task.priority} />
          <WorkOrderStatusChip status={task.status} />
          {printable ? (
            <DownloadButton
              kind="pdf"
              label={t("closureForm")}
              path={getPrintClosureFormUrl(id)}
              fallbackName={`${task.woNo}-kapanis-formu.pdf`}
              className="sm:ml-auto"
            />
          ) : null}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{task.title}</h1>
        <p className="text-sm text-muted-foreground">
          <DueLabel
            status={task.status}
            responseDueAt={task.responseDueAt}
            resolutionDueAt={task.resolutionDueAt}
            overdue={task.overdue}
          />
        </p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <GlassCard className="flex animate-rise-in flex-col gap-4 rounded-[28px] p-5 sm:p-6">
            {task.description ? (
              <p className="text-[15px] leading-relaxed whitespace-pre-line">{task.description}</p>
            ) : null}
            {task.interimMeasure ? (
              <p className="flex items-start gap-2 rounded-2xl bg-amber-500/10 px-3.5 py-3 text-sm text-amber-800 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  <span className="font-semibold">{t("interim")}: </span>
                  {task.interimMeasure}
                </span>
              </p>
            ) : null}
            {openHold ? (
              <p className="flex items-start gap-2 rounded-2xl bg-foreground/5 px-3.5 py-3 text-sm">
                <PauseCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  <span className="font-semibold">
                    {t("onHold", {
                      reason: openHold.reason ? holdLabel(openHold.reason) : "",
                    })}
                  </span>
                  {openHold.note ? ` · ${openHold.note}` : null}
                  {openHold.startedAt ? (
                    <span className="block text-xs text-muted-foreground">
                      {format.dateTime(new Date(openHold.startedAt), {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  ) : null}
                </span>
              </p>
            ) : null}
            {report?.description && report.description !== task.description ? (
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">{t("reportedText")}</p>
                <p className="text-sm leading-relaxed whitespace-pre-line">{report.description}</p>
              </div>
            ) : null}
            {place ? (
              <div className="flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">{t("place")}</p>
                <p className="text-sm font-medium">{place}</p>
              </div>
            ) : null}
          </GlassCard>

          <Card title={t("reportPhotos")} delay="60ms">
            <MediaGallery items={report?.attachments ?? []} label={t("reportPhotos")} />
          </Card>

          {coordinates ? (
            <Card
              title={t("location")}
              icon={<MapPin className="size-4 text-primary-text" aria-hidden />}
              delay="100ms"
            >
              <div className="h-64 overflow-hidden rounded-[20px] ring-1 ring-border/70">
                <LocationMap
                  sites={sites.data?.data ?? []}
                  position={[coordinates[0], coordinates[1]]}
                  readOnly
                  label={t("location")}
                />
              </div>
              {report?.locationNote ? (
                <p className="text-sm text-muted-foreground">
                  {t("locationNote")}: {report.locationNote}
                </p>
              ) : null}
            </Card>
          ) : null}

          {task.evidence?.length || task.resolutionNote ? (
            <Card title={t("repair")} delay="140ms">
              {task.resolutionNote ? (
                <p className="text-sm leading-relaxed whitespace-pre-line">{task.resolutionNote}</p>
              ) : null}
              <MediaGallery items={task.evidence ?? []} label={t("repairPhotos")} />
            </Card>
          ) : null}
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
          <GlassCard className="flex animate-rise-in flex-col gap-4 rounded-[28px] p-5 sm:p-6">
            <h2 className="text-sm font-semibold">{t("next")}</h2>
            <TaskActions key={task.status} task={loaded} meId={me.data?.data.id} />
          </GlassCard>
          <Card
            title={t("history")}
            icon={<History className="size-4 text-primary-text" aria-hidden />}
            delay="160ms"
          >
            <Timeline subject="workOrder" id={task.id} />
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Card({
  title,
  icon,
  delay,
  children,
}: {
  title: string;
  icon?: ReactNode;
  delay: string;
  children: ReactNode;
}) {
  return (
    <GlassCard
      className="flex animate-rise-in flex-col gap-3 rounded-[28px] p-5 sm:p-6"
      style={{ animationDelay: delay }}
    >
      <h2 className="flex items-center gap-1.5 text-sm font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </GlassCard>
  );
}
