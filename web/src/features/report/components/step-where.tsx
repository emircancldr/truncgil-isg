"use client";

import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { allowedOnSites, areaAt, LOOSE_FIX_METERS, type LngLat } from "@isg/api-client/report";
import {
  Building2,
  Crosshair,
  LoaderCircle,
  MapPinned,
  QrCode,
  TriangleAlert,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";

import { cn } from "@/lib/utils";

const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse rounded-[22px] bg-foreground/5" />,
});

export type QrPlace = {
  code: string;
  locationId: string;
  equipmentId?: string;
  /** "Ana Bina › Kompresör Odası · Kompresör 3" */
  label: string;
};

type Props = {
  sites: readonly CatalogSite[];
  /** Drawn buildings and zones: the one under the pin is named below the map. */
  areas: readonly CatalogArea[];
  position: LngLat | null;
  /** The GPS fix was off the site, so the pin waits at its centre to be moved. */
  outsideFix: boolean;
  onPosition: (position: LngLat, source: "map" | "gps") => void;
  accuracy?: number;
  locating: boolean;
  gpsProblem: "denied" | "failed" | null;
  onLocate: () => void;
  qr?: QrPlace;
  qrResolving: boolean;
  qrError: string | null;
  onScan: () => void;
  onClearQr: () => void;
  note: string;
  onNote: (note: string) => void;
};

export function StepWhere(props: Props) {
  const t = useTranslations("report.where");
  const tq = useTranslations("report.qr");
  const [tilesFailed, setTilesFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const area = props.position && !props.qr ? areaAt(props.position, props.areas) : undefined;
  const loose = props.accuracy !== undefined && props.accuracy > LOOSE_FIX_METERS;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={props.onLocate}
          disabled={props.locating}
          className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-2 text-sm font-medium backdrop-blur transition-colors hover:border-primary/40 disabled:opacity-60"
        >
          {props.locating ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Crosshair className="size-4 text-primary-text" aria-hidden />
          )}
          {props.locating ? t("locating") : t("locate")}
        </button>
        <button
          type="button"
          onClick={props.onScan}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-red to-brand-orange px-4 py-2 text-sm font-semibold text-white shadow-md shadow-primary/20 transition-transform hover:-translate-y-0.5"
        >
          {props.qrResolving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <QrCode className="size-4" aria-hidden />
          )}
          {props.qrResolving ? tq("resolving") : t("scan")}
        </button>
      </div>

      {props.qr ? (
        <div className="flex animate-rise-in items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
          <MapPinned
            className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
              {t("qrFound")}
            </p>
            <p className="text-sm font-medium">{props.qr.label}</p>
          </div>
          <button
            type="button"
            onClick={props.onClearQr}
            aria-label={t("qrClear")}
            className="rounded-full p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : null}
      {props.qrError ? (
        <p role="alert" className="text-sm text-destructive">
          {props.qrError}
        </p>
      ) : null}

      <div className="relative h-[46vh] min-h-72 overflow-hidden rounded-[24px] ring-1 ring-border/70 sm:h-96">
        <LocationMap
          sites={props.sites}
          position={props.position}
          onChange={(p) => {
            setBlocked(false);
            props.onPosition(p, "map");
          }}
          isAllowed={(p) => allowedOnSites(p, props.sites)}
          onRejected={() => setBlocked(true)}
          onTilesFailed={() => setTilesFailed(true)}
          label={t("title")}
        />
      </div>

      <div className="flex flex-col gap-1.5 text-sm" aria-live="polite">
        {props.outsideFix ? (
          <p className="flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-400">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {t("outside")}
          </p>
        ) : null}
        {blocked ? (
          <p role="alert" className="flex items-center gap-1.5 text-destructive">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {t("blocked")}
          </p>
        ) : null}
        {props.position && !props.qr && props.areas.length > 0 ? (
          <p className="flex items-center gap-1.5 font-medium">
            <Building2 className="size-4 shrink-0 text-primary-text" aria-hidden />
            {area ? t("area", { name: area.name ?? "" }) : t("areaNone")}
          </p>
        ) : null}
        <p className="text-muted-foreground">{t("hint")}</p>
        {props.accuracy ? (
          <p className={loose ? "text-amber-800 dark:text-amber-400" : "text-muted-foreground"}>
            {t(loose ? "looseFix" : "accuracy", { meters: Math.round(props.accuracy) })}
          </p>
        ) : null}
        {props.gpsProblem ? (
          <p className="text-amber-800 dark:text-amber-400">
            {t(props.gpsProblem === "denied" ? "gpsDenied" : "gpsFailed")}
          </p>
        ) : null}
        {tilesFailed ? (
          <p className="text-amber-800 dark:text-amber-400">{t("mapOffline")}</p>
        ) : null}
        {props.sites.length === 0 ? <p className="text-muted-foreground">{t("noSite")}</p> : null}
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t("note")}</span>
        <input
          value={props.note}
          onChange={(e) => props.onNote(e.target.value)}
          maxLength={200}
          placeholder={t("notePlaceholder")}
          className={cn(
            "h-12 rounded-2xl border border-border/70 bg-card/70 px-4 text-base backdrop-blur transition-shadow outline-none placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-3 focus:ring-ring/30 sm:text-sm",
          )}
        />
      </label>
    </div>
  );
}
