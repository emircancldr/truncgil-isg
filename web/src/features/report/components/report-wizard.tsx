"use client";

import { ApiError, resolveQrCode, useListCatalogAreas, useListCatalogSites } from "@isg/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { FormAlert } from "@/features/auth/components/form-alert";
import { cn } from "@/lib/utils";

import { nearestSite, placeOnSites, type LngLat } from "../geo";
import { useMedia } from "../media/use-media";
import { offlineDb, type QueuedReport } from "../queue/db";
import { sendQueued } from "../queue/sync";
import { photoRequired, type ReportTypeValue } from "../report-types";
import { DoneScreen } from "./done-screen";
import { QrScanner } from "./qr-scanner";
import { StepDetails, type EquipmentChoice } from "./step-details";
import { StepWhat } from "./step-what";
import { StepWhere, type QrPlace } from "./step-where";

const STEPS = ["what", "where", "details"] as const;

/**
 * The three-step report form (implementation plan, day 12). Every report is written to the
 * offline queue first and then sent with its own Idempotency-Key, so a lost connection or a
 * closed tab never loses it and a retry never duplicates it.
 */
export function ReportWizard({ initialQr }: { initialQr?: string }) {
  const t = useTranslations("report");
  const queryClient = useQueryClient();
  const sitesQuery = useListCatalogSites({ query: { staleTime: 10 * 60_000 } });
  const sites = useMemo(() => sitesQuery.data?.data ?? [], [sitesQuery.data]);
  const areasQuery = useListCatalogAreas({ query: { staleTime: 10 * 60_000 } });
  const areas = useMemo(() => areasQuery.data?.data ?? [], [areasQuery.data]);
  const media = useMedia();

  const [step, setStep] = useState(0);
  const [type, setType] = useState<ReportTypeValue>();
  const [position, setPosition] = useState<LngLat | null>(null);
  const [accuracy, setAccuracy] = useState<number>();
  const [outsideFix, setOutsideFix] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsProblem, setGpsProblem] = useState<"denied" | "failed" | null>(null);
  const [qr, setQr] = useState<QrPlace>();
  const [qrResolving, setQrResolving] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [note, setNote] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>();
  const [equipment, setEquipment] = useState<EquipmentChoice>();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reportNo?: string } | null>(null);
  const located = useRef(false);

  const fallBackToSite = useCallback(() => {
    const centre = nearestSite(null, sites)?.center?.coordinates;
    setPosition((current) => current ?? (centre ? [centre[0], centre[1]] : null));
  }, [sites]);

  /**
   * A GPS fix on the site drops the pin there; one off the site puts it at the site's centre
   * with a note to move it to the hazard, since a report cannot lie outside the site.
   */
  const placeFix = useCallback(
    (point: LngLat, meters?: number) => {
      const placed = placeOnSites(point, sites);
      setPosition(placed.position);
      setAccuracy(placed.outside ? undefined : meters);
      setOutsideFix(placed.outside);
      if (!placed.outside) {
        navigator.vibrate?.(15);
      }
    },
    [sites],
  );

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGpsProblem("failed");
      fallBackToSite();
      return;
    }
    setLocating(true);
    setGpsProblem(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        placeFix([p.coords.longitude, p.coords.latitude], p.coords.accuracy);
        setLocating(false);
      },
      (error) => {
        setGpsProblem(error.code === error.PERMISSION_DENIED ? "denied" : "failed");
        setLocating(false);
        fallBackToSite();
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }, [fallBackToSite, placeFix]);

  // The first visit to the location step asks the GPS once, unless a QR label placed the pin.
  useEffect(() => {
    if (step === 1 && !located.current && !position) {
      located.current = true;
      locate();
    }
  }, [step, position, locate]);

  const applyQr = useCallback(
    async (code: string) => {
      setScanning(false);
      setQrResolving(true);
      setQrError(null);
      try {
        const r = (await resolveQrCode(code)).data;
        const crumbs = r.location?.breadcrumb?.join(" › ") ?? r.location?.name ?? code;
        setQr({
          code,
          locationId: r.location!.id!,
          equipmentId: r.equipment?.id,
          label: r.equipment?.name ? `${crumbs} · ${r.equipment.name}` : crumbs,
        });
        setEquipment(undefined);
        const centre = r.center?.coordinates;
        if (centre) {
          setPosition([centre[0], centre[1]]);
          setAccuracy(undefined);
          setOutsideFix(false);
        }
        located.current = true;
      } catch (error) {
        setQrError(
          error instanceof ApiError && error.status === 404
            ? t("qr.notFound")
            : t("errors.generic"),
        );
      } finally {
        setQrResolving(false);
      }
    },
    [t],
  );

  // A label scanned with the phone camera opens /r/<code>, which lands here with ?qr=<code>.
  // The lookup starts after the first render, so the page shows at once while the label resolves.
  useEffect(() => {
    if (initialQr) {
      void Promise.resolve().then(() => applyQr(initialQr));
    }
  }, [initialQr, applyQr]);

  // Sites that load after the fix get the same rule: a pin off the site waits at its centre.
  const placed = position && !qr ? placeOnSites(position, sites) : null;
  const pin: LngLat | null = placed ? placed.position : position;
  const offSite = placed?.outside ?? false;

  const needsPhoto = photoRequired(type);
  const valid = [
    !!type && (!needsPhoto || media.items.some((m) => m.kind === "PHOTO")),
    pin !== null,
    description.trim().length > 0,
  ];

  async function submit() {
    if (!type || !pin) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    const key = crypto.randomUUID();
    const entry: QueuedReport = {
      key,
      createdAt: Date.now(),
      report: {
        type,
        description: description.trim(),
        source: "WEB",
        position: { type: "Point", coordinates: pin },
        locationId: qr?.locationId,
        equipmentId: qr?.equipmentId ?? equipment?.id,
        categoryId,
        locationNote: note.trim() || undefined,
      },
      media: media.items.map((m) => ({
        localId: m.localId,
        kind: m.kind,
        mimeType: m.mimeType,
        blob: m.blob,
        attachmentId: m.attachmentId,
      })),
      state: "pending",
      attempts: 0,
    };
    await offlineDb().reports.put(entry);
    if (!navigator.onLine) {
      setDone({});
      setSubmitting(false);
      return;
    }
    const outcome = await sendQueued(key);
    setSubmitting(false);
    if (outcome.status === "sent") {
      void queryClient.invalidateQueries({ queryKey: ["/api/v1/me/reports"] });
      setDone({ reportNo: outcome.report.reportNo });
    } else if (outcome.status === "waiting") {
      setDone({});
    } else {
      // Still on the form: let the user fix it instead of keeping a refused copy in the queue.
      await offlineDb().reports.delete(key);
      setSubmitError(
        outcome.code && t.has(`errors.${outcome.code}`)
          ? t(`errors.${outcome.code}`)
          : t("errors.generic"),
      );
    }
  }

  if (done) {
    return (
      <DoneScreen
        reportNo={done.reportNo}
        // A fresh page: the form, its uploads and object URLs start over.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        onAnother={() => window.location.assign("/bildirimler/yeni")}
      />
    );
  }

  const last = step === STEPS.length - 1;
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-28 sm:pb-6">
      <header className="flex animate-rise-in flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
          <span className="text-sm text-muted-foreground">
            {t("stepOf", { current: step + 1, total: STEPS.length })}
          </span>
        </div>
        <ol className="grid grid-cols-3 gap-2" aria-label={t("title")}>
          {STEPS.map((s, i) => (
            <li
              key={s}
              className="flex flex-col gap-1.5"
              aria-current={i === step ? "step" : undefined}
            >
              <span className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-brand-red to-brand-orange transition-all duration-500 ease-out"
                  style={{ width: i < step ? "100%" : i === step ? "50%" : "0%" }}
                />
              </span>
              <span
                className={cn(
                  "text-xs font-medium",
                  i === step ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {t(`steps.${s}`)}
              </span>
            </li>
          ))}
        </ol>
      </header>

      <GlassCard className="rounded-[30px] p-5 sm:p-7">
        <div key={step} className="animate-rise-in">
          <h2 className="mb-5 text-lg font-semibold">{t(`steps.${STEPS[step]}`)}</h2>
          {step === 0 ? (
            <StepWhat
              type={type}
              onType={setType}
              media={media.items}
              mediaError={media.error}
              onAddMedia={(files) => void media.add(files)}
              onRemoveMedia={media.remove}
              onRetryMedia={media.retry}
            />
          ) : step === 1 ? (
            <StepWhere
              sites={sites}
              areas={areas}
              position={pin}
              outsideFix={outsideFix || offSite}
              onPosition={(p) => {
                setPosition(p);
                setAccuracy(undefined);
                setOutsideFix(false);
              }}
              accuracy={accuracy}
              locating={locating}
              gpsProblem={gpsProblem}
              onLocate={locate}
              qr={qr}
              qrResolving={qrResolving}
              qrError={qrError}
              onScan={() => setScanning(true)}
              onClearQr={() => setQr(undefined)}
              note={note}
              onNote={setNote}
            />
          ) : (
            <StepDetails
              description={description}
              onDescription={setDescription}
              categoryId={categoryId}
              onCategory={setCategoryId}
              equipment={equipment}
              onEquipment={setEquipment}
              equipmentFromQr={!!qr?.equipmentId}
            />
          )}
        </div>
        {submitError ? (
          <div className="mt-5">
            <FormAlert message={submitError} />
          </div>
        ) : null}
      </GlassCard>

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-border/50 bg-background/80 p-3 backdrop-blur-xl sm:static sm:border-none sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        {step > 0 ? (
          <GlassButton
            type="button"
            size="lg"
            onClick={() => setStep(step - 1)}
            icon={<ArrowLeft aria-hidden />}
            iconPosition="start"
            className="flex-1 sm:flex-none"
          >
            {t("back")}
          </GlassButton>
        ) : null}
        <GlassButton
          type="button"
          size="lg"
          material="tinted"
          disabled={!valid[step] || submitting || (last && media.busy)}
          onClick={() => (last ? void submit() : setStep(step + 1))}
          icon={last ? <Send aria-hidden /> : <ArrowRight aria-hidden />}
          className="flex-[2] bg-primary text-primary-foreground sm:ml-auto sm:flex-none sm:px-8"
        >
          {last ? (submitting ? t("submitting") : t("submit")) : t("next")}
        </GlassButton>
      </div>

      {scanning ? (
        <QrScanner onCode={(code) => void applyQr(code)} onClose={() => setScanning(false)} />
      ) : null}
    </div>
  );
}
