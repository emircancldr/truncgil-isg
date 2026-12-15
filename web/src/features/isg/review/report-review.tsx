"use client";

import { ApiError, useGetReport, useListCatalogSites } from "@isg/api-client";
import { ArrowLeft, History, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import Link from "next/link";
import { use, type ReactNode } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { StatusChip } from "@/features/my-reports/status-chip";

import { MediaGallery } from "../components/media-gallery";
import { Timeline } from "@/features/activity/timeline";

import { ReportFacts } from "./report-facts";
import { ReviewPanel } from "./review-panel";

const LocationMap = dynamic(() => import("@/features/report/components/location-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-foreground/5" />,
});

type Props = { params: Promise<{ id: string }> };

/** One report as the OHS specialist reviews it: evidence, place, history and the decision. */
export function ReportReview({ params }: Props) {
  const { id } = use(params);
  const t = useTranslations();
  const { data, isPending, error, isFetching, refetch } = useGetReport(id);
  const sites = useListCatalogSites({ query: { staleTime: 10 * 60_000 } });
  const report = data?.data;

  const back = (
    <Link
      href="/isg/degerlendirme"
      className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t("isg.review.back")}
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
  if (error || !report?.id) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        {back}
        {error instanceof ApiError && error.status === 404 ? (
          <p className="text-muted-foreground">{t("isg.review.notFound")}</p>
        ) : (
          <LoadError
            message={t("isg.review.loadError")}
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        )}
      </div>
    );
  }

  const coordinates = report.position?.coordinates;
  const loaded = { ...report, id: report.id };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      {back}
      <header className="flex animate-rise-in flex-wrap items-center gap-2.5">
        <h1 className="font-mono text-2xl font-semibold tracking-tight">{report.reportNo}</h1>
        <StatusChip status={report.status} />
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <GlassCard className="flex animate-rise-in flex-col gap-5 rounded-[28px] p-5 sm:p-6">
            <p className="text-[15px] leading-relaxed whitespace-pre-line">{report.description}</p>
            <ReportFacts report={report} />
          </GlassCard>

          <Card title={t("isg.review.media")} delay="60ms">
            <MediaGallery items={report.attachments ?? []} label={t("isg.review.media")} />
          </Card>

          {coordinates ? (
            <Card
              title={t("isg.review.location")}
              icon={<MapPin className="size-4 text-primary-text" aria-hidden />}
              delay="100ms"
            >
              <div className="h-72 overflow-hidden rounded-[20px] ring-1 ring-border/70">
                <LocationMap
                  sites={sites.data?.data ?? []}
                  position={[coordinates[0], coordinates[1]]}
                  readOnly
                  label={t("isg.review.location")}
                />
              </div>
              {report.locationNote ? (
                <p className="text-sm text-muted-foreground">
                  {t("isg.review.locationNote")}: {report.locationNote}
                </p>
              ) : null}
            </Card>
          ) : null}
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
          <ReviewPanel report={loaded} />
          <Card
            title={t("activity.title")}
            icon={<History className="size-4 text-primary-text" aria-hidden />}
            delay="160ms"
          >
            <Timeline subject="report" id={report.id} />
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
