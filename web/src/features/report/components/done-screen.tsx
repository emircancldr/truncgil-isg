"use client";

import { ClipboardList, CloudOff, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { GlassButton, GlassCard } from "@/components/liquid-glass";

/** After sending: the report number, or a note that it waits on this device for a connection. */
export function DoneScreen({ reportNo, onAnother }: { reportNo?: string; onAnother: () => void }) {
  const t = useTranslations("report.done");
  const queued = !reportNo;
  return (
    <GlassCard className="mx-auto flex w-full max-w-lg animate-rise-in flex-col items-center gap-5 rounded-[32px] p-8 text-center">
      {queued ? (
        <span className="grid size-20 place-items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <CloudOff className="size-9" aria-hidden />
        </span>
      ) : (
        <svg viewBox="0 0 80 80" className="size-20" aria-hidden>
          <circle
            cx="40"
            cy="40"
            r="36"
            fill="none"
            stroke="var(--brand-red)"
            strokeOpacity="0.15"
            strokeWidth="6"
          />
          <circle
            cx="40"
            cy="40"
            r="36"
            fill="none"
            stroke="url(#done-g)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="226"
            strokeDashoffset="226"
            transform="rotate(-90 40 40)"
            style={{ animation: "done-ring 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
          />
          <path
            d="M25 41l10 10 20-22"
            fill="none"
            stroke="var(--brand-red)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="48"
            strokeDashoffset="48"
            style={{ animation: "done-check 400ms ease-out 550ms forwards" }}
          />
          <defs>
            <linearGradient id="done-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--brand-red)" />
              <stop offset="1" stopColor="var(--brand-orange)" />
            </linearGradient>
          </defs>
        </svg>
      )}
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          {queued ? t("queuedTitle") : t("sentTitle")}
        </h2>
        <p className="text-muted-foreground">
          {queued ? t("queuedBody") : t("sentBody", { reportNo })}
        </p>
      </div>
      <div className="flex w-full flex-col gap-2.5 sm:flex-row">
        <GlassButton
          type="button"
          size="lg"
          onClick={onAnother}
          icon={<Plus aria-hidden />}
          iconPosition="start"
          className="w-full sm:flex-1"
        >
          {t("another")}
        </GlassButton>
        <GlassButton
          asChild
          size="lg"
          material="tinted"
          icon={<ClipboardList aria-hidden />}
          iconPosition="start"
          className="w-full bg-primary text-primary-foreground sm:flex-1"
        >
          <Link href="/bildirimlerim">{t("mine")}</Link>
        </GlassButton>
      </div>
    </GlassCard>
  );
}
