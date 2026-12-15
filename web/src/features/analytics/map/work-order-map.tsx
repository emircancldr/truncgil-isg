"use client";

import {
  getPrintClosureFormUrl,
  type GetWorkOrderMapPriority,
  useGetWorkOrderMap,
  useListCatalogAreas,
  useListCatalogSites,
} from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { AlarmClock, Building2, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { GlassCard } from "@/components/liquid-glass";
import { PriorityChip, WorkOrderStatusChip } from "@/features/isg/components/chips";
import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import { DownloadButton } from "../download";
import { UnitFilter, useUnitScope } from "../unit-scope";
import { HeatControls, HeatLegend, HeatStatus, useHeatLayer } from "./heat-layer";
import { type MapPin, PRIORITIES, PRIORITY_RADIUS, STATUS_COLORS, toPins } from "./map-data";

const WorkOrderMapCanvas = dynamic(() => import("./work-order-map-canvas"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse rounded-[22px] bg-foreground/5" />,
});

const STATUSES = Object.keys(STATUS_COLORS);

/**
 * Open work orders on the plant map (FR-RPR-02): coloured by status, sized by priority, ringed
 * when overdue. Picking a pin on the map or in the list shows its summary; the report density of
 * a period can lie under the pins. Unit managers see the work of their units only.
 */
export function WorkOrderMap() {
  const t = useTranslations("analytics.map");
  const tStatus = useTranslations("isg.workOrderStatus");
  const tPriority = useTranslations("isg.priority");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState<GetWorkOrderMapPriority | "">("");
  const [unitId, setUnitId] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const scope = useUnitScope();
  const heatLayer = useHeatLayer(scope.canRead, unitId || undefined);
  const sites = useListCatalogSites({ query: { staleTime: 5 * 60_000 } });
  const areas = useListCatalogAreas({ query: { staleTime: 5 * 60_000 } });
  const result = useGetWorkOrderMap(
    { status: status || undefined, priority: priority || undefined, unitId: unitId || undefined },
    { query: { placeholderData: keepPreviousData, refetchInterval: 60_000 } },
  );

  const pins = useMemo(() => toPins(result.data?.data), [result.data]);
  const selected = pins.find((pin) => pin.id === selectedId);
  const truncated = result.data?.data.truncated === true;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label>
          <span className="sr-only">{t("status")}</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setSelectedId(null);
            }}
            className={field}
          >
            <option value="">{t("allOpen")}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {tStatus(s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">{t("priority")}</span>
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value as GetWorkOrderMapPriority | "");
              setSelectedId(null);
            }}
            className={field}
          >
            <option value="">{t("allPriorities")}</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {`${p} · ${tPriority(p)}`}
              </option>
            ))}
          </select>
        </label>
        <UnitFilter
          scope={scope}
          value={unitId}
          onChange={(id) => {
            setUnitId(id);
            setSelectedId(null);
          }}
        />
        <HeatControls layer={heatLayer} />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {result.isPending ? " " : t("count", { count: pins.length })}
        </p>
      </div>

      <HeatStatus layer={heatLayer} />

      {truncated ? (
        <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
          {t("truncated", { count: pins.length })}
        </p>
      ) : null}
      {result.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="relative h-[60vh] min-h-96 animate-rise-in overflow-hidden rounded-[24px] ring-1 ring-border/70">
          <WorkOrderMapCanvas
            sites={sites.data?.data ?? []}
            areas={areas.data?.data ?? []}
            pins={pins}
            selectedId={selectedId}
            onSelect={setSelectedId}
            heat={heatLayer.heat}
            label={t("mapLabel")}
          />
          <Legend heat={heatLayer.on} />
          {selected ? <PinCard pin={selected} onClose={() => setSelectedId(null)} /> : null}
        </div>

        <PinList pins={pins} selectedId={selectedId} onSelect={setSelectedId} />
      </div>
    </div>
  );
}

function Legend({ heat }: { heat: boolean }) {
  const t = useTranslations("analytics.map");
  const tStatus = useTranslations("isg.workOrderStatus");
  return (
    <div className="pointer-events-none absolute top-3 left-3 hidden max-w-52 flex-col gap-1.5 rounded-2xl bg-card/85 p-3 text-xs shadow-md ring-1 ring-border/60 backdrop-blur sm:flex">
      <p className="font-semibold">{t("legend.title")}</p>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
        {STATUSES.slice(0, 6).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: STATUS_COLORS[s] }}
              aria-hidden
            />
            {tStatus(s)}
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5 text-muted-foreground">
        <span className="size-3 shrink-0 rounded-full border-[3px] border-brand-red" aria-hidden />
        {t("legend.overdue")}
      </p>
      <p className="text-muted-foreground">{t("legend.size")}</p>
      {heat ? <HeatLegend /> : null}
    </div>
  );
}

function DueLine({ pin }: { pin: MapPin }) {
  const t = useTranslations("analytics.map");
  const format = useFormatter();
  if (!pin.resolutionDueAt) {
    return null;
  }
  const at = format.dateTime(new Date(pin.resolutionDueAt), {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <p
      className={cn(
        "flex items-center gap-1.5 text-sm",
        pin.overdue ? "font-medium text-destructive" : "text-muted-foreground",
      )}
    >
      <AlarmClock className="size-4 shrink-0" aria-hidden />
      {pin.overdue ? t("overdueSince", { at }) : t("dueAt", { at })}
    </p>
  );
}

function PinCard({ pin, onClose }: { pin: MapPin; onClose: () => void }) {
  const t = useTranslations("analytics.map");
  return (
    <section
      aria-label={pin.title ?? pin.woNo}
      className="absolute right-3 bottom-3 left-3 flex animate-rise-in flex-col gap-2.5 rounded-[22px] bg-card/90 p-4 shadow-lg ring-1 ring-border/60 backdrop-blur sm:right-auto sm:w-80"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted-foreground">{pin.woNo}</p>
          <h2 className="leading-snug font-semibold">{pin.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <WorkOrderStatusChip status={pin.status} />
        <PriorityChip priority={pin.priority} />
      </div>
      {pin.unitName ? (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Building2 className="size-4 shrink-0" aria-hidden />
          {pin.unitName}
        </p>
      ) : null}
      <DueLine pin={pin} />
      <DownloadButton
        kind="pdf"
        label={t("closureForm")}
        path={getPrintClosureFormUrl(pin.id)}
        fallbackName={`${pin.woNo}-kapanis-formu.pdf`}
      />
    </section>
  );
}

function PinList({
  pins,
  selectedId,
  onSelect,
}: {
  pins: readonly MapPin[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations("analytics.map");
  return (
    <GlassCard className="flex max-h-[60vh] min-h-0 flex-col rounded-[24px] p-2">
      <h2 className="px-3 pt-2 pb-1 text-sm font-semibold">{t("listTitle")}</h2>
      {pins.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="flex min-h-0 flex-col gap-1 overflow-y-auto p-1">
          {pins.map((pin) => (
            <li key={pin.id}>
              <button
                type="button"
                onClick={() => onSelect(pin.id)}
                aria-pressed={pin.id === selectedId}
                className={cn(
                  "flex w-full items-start gap-2.5 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-foreground/6",
                  pin.id === selectedId && "bg-primary/10 ring-1 ring-primary/30",
                )}
              >
                <span
                  className={cn(
                    "mt-1 shrink-0 rounded-full",
                    pin.overdue && "ring-2 ring-brand-red ring-offset-1 ring-offset-card",
                  )}
                  style={{
                    background: STATUS_COLORS[pin.status ?? ""] ?? STATUS_COLORS.CANCELLED,
                    width: (PRIORITY_RADIUS[pin.priority ?? ""] ?? 6) * 1.2,
                    height: (PRIORITY_RADIUS[pin.priority ?? ""] ?? 6) * 1.2,
                  }}
                  aria-hidden
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{pin.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {pin.woNo} · {pin.priority}
                    {pin.overdue ? ` · ${t("overdue")}` : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
