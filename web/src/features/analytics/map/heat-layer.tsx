"use client";

import { useGetReportHeatmap } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { Flame } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import { HEAT_PERIODS, HEAT_RAMP, type HeatPeriod, toHeat } from "./map-data";
import { usePeriodStart } from "./use-period-start";

const DEFAULT_PERIOD: HeatPeriod = 30;

/**
 * The report density layer (FR-RPR-02) and its period. Off by default and asked for only once
 * turned on. A unit manager gets the reports that became work of their units.
 */
export function useHeatLayer(allowed: boolean, unitId?: string) {
  const [on, setOn] = useState(false);
  const [period, setPeriod] = useState<HeatPeriod>(DEFAULT_PERIOD);
  const from = usePeriodStart(period);
  const query = useGetReportHeatmap(
    { from: from ?? undefined, unitId },
    {
      query: {
        enabled: allowed && on && from !== null,
        placeholderData: keepPreviousData,
        staleTime: 60_000,
      },
    },
  );
  const heat = useMemo(
    () => (allowed && on && query.data ? toHeat(query.data.data) : null),
    [allowed, on, query.data],
  );
  return {
    allowed,
    on,
    setOn,
    period,
    setPeriod,
    heat,
    loading: on && query.isFetching,
    failed: on && query.isError,
  };
}

export type HeatLayer = ReturnType<typeof useHeatLayer>;

export function HeatControls({ layer }: { layer: HeatLayer }) {
  const t = useTranslations("analytics.map.heat");
  if (!layer.allowed) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        aria-pressed={layer.on}
        onClick={() => layer.setOn(!layer.on)}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-2xl border px-3.5 text-sm font-medium backdrop-blur transition-colors",
          layer.on
            ? "border-brand-red/40 bg-brand-red/10 text-brand-red"
            : "border-border/70 bg-card/70 hover:border-primary/40",
        )}
      >
        <Flame className="size-4" aria-hidden />
        {t("toggle")}
      </button>
      {layer.on ? (
        <label>
          <span className="sr-only">{t("period")}</span>
          <select
            value={layer.period}
            onChange={(e) => layer.setPeriod(Number(e.target.value) as HeatPeriod)}
            className={field}
          >
            {HEAT_PERIODS.map((days) => (
              <option key={days} value={days}>
                {t(`periods.${days}`)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  );
}

/** What the layer shows: how many reports, a warning when cut short, and the colour scale. */
export function HeatStatus({ layer }: { layer: HeatLayer }) {
  const t = useTranslations("analytics.map.heat");
  if (!layer.on) {
    return null;
  }
  if (layer.failed) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {t("loadError")}
      </p>
    );
  }
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      {layer.heat ? t("count", { count: layer.heat.reports }) : " "}
      {layer.heat?.truncated ? ` ${t("truncated")}` : ""}
    </p>
  );
}

export function HeatLegend() {
  const t = useTranslations("analytics.map.heat");
  const gradient = `linear-gradient(to right, ${HEAT_RAMP.map(([at, color]) => `${color} ${at * 100}%`).join(", ")})`;
  return (
    <div className="flex flex-col gap-1">
      <p className="font-semibold">{t("legend")}</p>
      <span
        className="h-2 w-full rounded-full ring-1 ring-border/50"
        style={{ background: gradient }}
      />
      <span className="flex justify-between text-muted-foreground">
        <span>{t("few")}</span>
        <span>{t("many")}</span>
      </span>
    </div>
  );
}
