"use client";

import { CloudOff, LoaderCircle, RotateCw, Trash2, TriangleAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { offlineDb, type QueuedReport } from "@/features/report/queue/db";
import { processQueue } from "@/features/report/queue/sync";
import { useQueuedReports } from "@/features/report/queue/use-queue";
import { cn } from "@/lib/utils";

/** Reports written on this device that have not reached the server yet (UAT-10). */
export function PendingReports() {
  const t = useTranslations();
  const format = useFormatter();
  const queued = useQueuedReports();
  if (queued.length === 0) {
    return null;
  }

  const sendNow = async (entry: QueuedReport) => {
    if (entry.state === "failed") {
      await offlineDb().reports.update(entry.key, {
        state: "pending",
        errorCode: undefined,
        errorMessage: undefined,
      });
    }
    await processQueue();
  };

  const discard = async (entry: QueuedReport) => {
    if (window.confirm(t("myReports.discardConfirm"))) {
      await offlineDb().reports.delete(entry.key);
    }
  };

  return (
    <section className="flex animate-rise-in flex-col gap-3" aria-labelledby="pending-title">
      <h2
        id="pending-title"
        className="text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase"
      >
        {t("myReports.pendingTitle")}
      </h2>
      <ul className="flex flex-col gap-3">
        {queued.map((entry) => (
          <li
            key={entry.key}
            className={cn(
              "flex flex-col gap-3 rounded-[22px] border border-dashed p-4 backdrop-blur sm:flex-row sm:items-center",
              entry.state === "failed"
                ? "border-destructive/40 bg-destructive/5"
                : "border-amber-500/40 bg-amber-500/5",
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span
                className={cn(
                  "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                  entry.state === "failed"
                    ? "bg-destructive/10 text-destructive"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                )}
              >
                {entry.state === "sending" ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                ) : entry.state === "failed" ? (
                  <TriangleAlert className="size-3.5" aria-hidden />
                ) : (
                  <CloudOff className="size-3.5" aria-hidden />
                )}
                {t(
                  `myReports.${entry.state === "sending" ? "sending" : entry.state === "failed" ? "failed" : "pending"}`,
                )}
              </span>
              <p className="line-clamp-2 font-medium">{entry.report.description}</p>
              <p className="text-xs text-muted-foreground">
                {t(`report.types.${entry.report.type}.label`)} ·{" "}
                {format.dateTime(new Date(entry.createdAt), {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                · {t("myReports.attachments", { count: entry.media.length })}
              </p>
              {entry.state === "failed" ? (
                <p className="text-xs text-destructive">
                  {entry.errorCode && t.has(`report.errors.${entry.errorCode}`)
                    ? t(`report.errors.${entry.errorCode}`)
                    : (entry.errorMessage ?? t("report.errors.generic"))}
                </p>
              ) : null}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void sendNow(entry)}
                disabled={entry.state === "sending"}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity disabled:opacity-50"
              >
                <RotateCw className="size-3.5" aria-hidden />
                {t("myReports.sendNow")}
              </button>
              <button
                type="button"
                onClick={() => void discard(entry)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" aria-hidden />
                {t("myReports.discard")}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
