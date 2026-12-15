"use client";

import {
  type Slice,
  type Summary,
  useGetDashboardSummary,
  getExportWorkOrdersUrl,
  useGetDashboardTrends,
} from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { AlarmClock, CircleCheck, FolderOpen, Gauge, Hourglass, Timer, Wrench } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { type ReactNode, useMemo, useState } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import { DownloadButton } from "../download";
import { usePeriodStart } from "../map/use-period-start";
import { comparesUnits, UnitFilter, useUnitScope } from "../unit-scope";
import { RankedBars, TableView, TREND_SERIES, TrendChart, type TrendSeries } from "./charts";
import {
  DASHBOARD_PERIODS,
  type DashboardPeriod,
  intervalFor,
  rankedRows,
  splitMinutes,
  trendRows,
} from "./dashboard-data";

const DEFAULT_PERIOD: DashboardPeriod = 30;

/**
 * Key figures, the trend and where the work comes from (FR-RPR-01), for a period and
 * optionally one unit. OHS specialists and executives see every unit; a unit manager sees the
 * units they manage, without the breakdown by unit when that is a single one.
 */
export function Dashboard() {
  const t = useTranslations("analytics.dashboard");
  const format = useFormatter();
  const [period, setPeriod] = useState<DashboardPeriod>(DEFAULT_PERIOD);
  const from = usePeriodStart(period);
  const [unitId, setUnitId] = useState("");

  const scope = useUnitScope();
  const byUnit = comparesUnits(scope);

  const params = { from: from ?? undefined, unitId: unitId || undefined };
  const ready = from !== null;
  const interval = intervalFor(period);
  const summary = useGetDashboardSummary(params, {
    query: { enabled: ready, placeholderData: keepPreviousData, refetchInterval: 120_000 },
  });
  const trends = useGetDashboardTrends(
    { ...params, interval },
    { query: { enabled: ready, placeholderData: keepPreviousData, refetchInterval: 120_000 } },
  );

  const data = summary.data?.data;
  const rows = useMemo(() => trendRows(trends.data?.data.points), [trends.data]);
  const names: Record<TrendSeries, string> = {
    reported: t("series.reported"),
    opened: t("series.opened"),
    resolved: t("series.resolved"),
  };
  const formatStart = (start: string) =>
    interval === "MONTH"
      ? format.dateTime(new Date(start), { month: "short", year: "numeric" })
      : format.dateTime(new Date(start), { day: "numeric", month: "short" });

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex animate-rise-in flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label>
            <span className="sr-only">{t("period")}</span>
            <select
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value) as DashboardPeriod)}
              className={field}
            >
              {DASHBOARD_PERIODS.map((days) => (
                <option key={days} value={days}>
                  {t(`periods.${days}`)}
                </option>
              ))}
            </select>
          </label>
          <UnitFilter scope={scope} value={unitId} onChange={setUnitId} />
          <DownloadButton
            kind="xlsx"
            label={t("excel")}
            path={getExportWorkOrdersUrl(params)}
            fallbackName="is-emirleri.xlsx"
            disabled={!ready}
          />
        </div>
      </header>

      {summary.isError || trends.isError ? (
        <LoadError
          message={t("loadError")}
          onRetry={() => {
            if (summary.isError) void summary.refetch();
            if (trends.isError) void trends.refetch();
          }}
          retrying={summary.isFetching || trends.isFetching}
        />
      ) : null}

      <KeyFigures summary={data} pending={summary.isPending} />

      <Section title={t("trend.title")} subtitle={t(`trend.by.${interval}`)}>
        {rows.length > 0 ? (
          <>
            <TrendChart rows={rows} formatLabel={formatStart} names={names} />
            <TableView
              caption={t("trend.title")}
              head={[t("trend.start"), ...TREND_SERIES.map((s) => names[s])]}
              rows={rows.map((r) => [formatStart(r.start), r.reported, r.opened, r.resolved])}
            />
          </>
        ) : (
          <Empty pending={trends.isPending} failed={trends.isError} />
        )}
      </Section>

      <div className={cn("grid gap-6", byUnit ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
        {byUnit ? (
          <Distribution
            title={t("by.unit")}
            slices={data?.distributions?.byUnit}
            pending={summary.isPending}
            failed={summary.isError}
          />
        ) : null}
        <Distribution
          title={t("by.location")}
          slices={data?.distributions?.byLocation}
          pending={summary.isPending}
          failed={summary.isError}
        />
        <Distribution
          title={t("by.category")}
          slices={data?.distributions?.byCategory}
          pending={summary.isPending}
          failed={summary.isError}
        />
      </div>
    </div>
  );
}

function Section({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <GlassCard className={cn("flex animate-rise-in flex-col gap-4 rounded-[26px] p-5", className)}>
      <div>
        <h2 className="font-semibold">{title}</h2>
        {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children}
    </GlassCard>
  );
}

/** Where a chart would be: loading, the data that did not arrive, or a period with none. */
function Empty({ pending, failed = false }: { pending: boolean; failed?: boolean }) {
  const t = useTranslations("analytics.dashboard");
  return pending ? (
    <div className="h-40 animate-pulse rounded-2xl bg-foreground/5" aria-hidden />
  ) : (
    <p className="py-8 text-center text-sm text-muted-foreground">
      {failed ? t("unavailable") : t("empty")}
    </p>
  );
}

function Distribution({
  title,
  slices,
  pending,
  failed,
}: {
  title: string;
  slices: readonly Slice[] | undefined;
  pending: boolean;
  failed: boolean;
}) {
  const t = useTranslations("analytics.dashboard");
  const rows = rankedRows(slices, { other: t("other"), unnamed: t("unnamed") });
  return (
    <Section title={title} subtitle={t("by.subtitle")}>
      {rows.length > 0 ? (
        <>
          <RankedBars rows={rows} />
          <TableView
            caption={title}
            head={[t("name"), t("count")]}
            rows={rows.map((r) => [r.label, r.count])}
          />
        </>
      ) : (
        <Empty pending={pending} failed={failed} />
      )}
    </Section>
  );
}

function KeyFigures({ summary, pending }: { summary: Summary | undefined; pending: boolean }) {
  const t = useTranslations("analytics.dashboard.figures");
  const format = useFormatter();
  const duration = (minutes: number | undefined) => {
    if (minutes === undefined || minutes === null) {
      return "—";
    }
    const { days, hours, minutes: mins } = splitMinutes(minutes);
    if (days > 0) {
      return t("days", { days, hours });
    }
    return hours > 0 ? t("hours", { hours, minutes: mins }) : t("minutes", { minutes: mins });
  };
  const overdue = summary?.overdue ?? 0;
  const tiles: {
    key: string;
    label: string;
    value: string;
    note: string;
    icon: ReactNode;
    alert?: boolean;
  }[] = [
    {
      key: "open",
      label: t("open"),
      value: format.number(summary?.open ?? 0),
      note: t("now"),
      icon: <FolderOpen className="size-4" aria-hidden />,
    },
    {
      key: "overdue",
      label: t("overdue"),
      value: format.number(overdue),
      note: t("now"),
      icon: <AlarmClock className="size-4" aria-hidden />,
      alert: overdue > 0,
    },
    {
      key: "opened",
      label: t("opened"),
      value: format.number(summary?.opened ?? 0),
      note: t("inPeriod"),
      icon: <Wrench className="size-4" aria-hidden />,
    },
    {
      key: "resolved",
      label: t("resolved"),
      value: format.number(summary?.resolved ?? 0),
      note: t("inPeriod"),
      icon: <CircleCheck className="size-4" aria-hidden />,
    },
    {
      key: "response",
      label: t("response"),
      value: duration(summary?.avgResponseMinutes),
      note: t("responseNote"),
      icon: <Timer className="size-4" aria-hidden />,
    },
    {
      key: "resolution",
      label: t("resolution"),
      value: duration(summary?.avgResolutionMinutes),
      note: t("resolutionNote"),
      icon: <Hourglass className="size-4" aria-hidden />,
    },
    {
      key: "onTime",
      label: t("onTime"),
      value:
        summary?.onTimeRate === undefined || summary.onTimeRate === null
          ? "—"
          : format.number(summary.onTimeRate, { style: "percent", maximumFractionDigits: 0 }),
      note: t("onTimeNote"),
      icon: <Gauge className="size-4" aria-hidden />,
    },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {tiles.map((tile, i) => (
        <li key={tile.key} className="animate-rise-in" style={{ animationDelay: `${i * 0.03}s` }}>
          <GlassCard className="flex h-full flex-col gap-1.5 rounded-[22px] p-4">
            <p
              className={cn(
                "flex items-center gap-1.5 text-xs font-medium text-muted-foreground",
                tile.alert && "text-destructive",
              )}
            >
              {tile.icon}
              {tile.label}
            </p>
            {pending ? (
              <span className="h-8 w-16 animate-pulse rounded-lg bg-foreground/8" aria-hidden />
            ) : (
              <p
                className={cn(
                  "text-2xl font-semibold tracking-tight",
                  tile.alert && "text-destructive",
                )}
              >
                {tile.value}
              </p>
            )}
            <p className="text-xs text-muted-foreground">{tile.note}</p>
          </GlassCard>
        </li>
      ))}
    </ul>
  );
}
