"use client";

import { REPORT_TYPES, photoRequired, type ReportTypeValue } from "@isg/api-client/report";
import { Check, HardHat, TriangleAlert, Wrench, Zap } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import type { MediaError, MediaItem } from "../media/use-media";
import { MediaPicker } from "./media-picker";

const ICONS = { triangle: TriangleAlert, user: HardHat, zap: Zap, wrench: Wrench } as const;

type Props = {
  type?: ReportTypeValue;
  onType: (type: ReportTypeValue) => void;
  media: MediaItem[];
  mediaError: MediaError | null;
  onAddMedia: (files: FileList) => void;
  onRemoveMedia: (localId: string) => void;
  onRetryMedia: (localId: string) => void;
};

export function StepWhat({
  type,
  onType,
  media,
  mediaError,
  onAddMedia,
  onRemoveMedia,
  onRetryMedia,
}: Props) {
  const t = useTranslations("report");
  const needsPhoto = photoRequired(type);
  const hasPhoto = media.some((m) => m.kind === "PHOTO");

  return (
    <div className="flex flex-col gap-7">
      <div role="radiogroup" aria-label={t("steps.what")} className="grid grid-cols-2 gap-3">
        {REPORT_TYPES.map((option, i) => {
          const Icon = ICONS[option.icon];
          const selected = type === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onType(option.value)}
              className={cn(
                "group relative flex animate-rise-in flex-col items-start gap-3 rounded-[22px] border p-4 text-left transition-all duration-200 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none",
                selected
                  ? "border-primary/60 bg-primary/10 shadow-[0_8px_24px_-12px_var(--brand-red)]"
                  : "border-border/70 bg-card/60 backdrop-blur hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md",
              )}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <span
                className={cn(
                  "grid size-11 place-items-center rounded-2xl transition-colors duration-200",
                  selected
                    ? "bg-gradient-to-br from-brand-red to-brand-orange text-white"
                    : "bg-accent text-accent-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{t(`types.${option.value}.label`)}</span>
                <span className="text-xs leading-snug text-muted-foreground">
                  {t(`types.${option.value}.hint`)}
                </span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground transition-all duration-200",
                  selected ? "scale-100 opacity-100" : "scale-50 opacity-0",
                )}
              >
                <Check className="size-3.5" />
              </span>
            </button>
          );
        })}
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">{t("media.title")}</h3>
          <p
            className={cn(
              "text-sm",
              needsPhoto && !hasPhoto ? "text-primary-text" : "text-muted-foreground",
            )}
          >
            {needsPhoto ? t("media.required") : t("media.optional")}
          </p>
        </div>
        <MediaPicker
          items={media}
          onAdd={onAddMedia}
          onRemove={onRemoveMedia}
          onRetry={onRetryMedia}
        />
        {mediaError ? (
          <p role="alert" className="text-sm text-destructive">
            {t(`media.errors.${mediaError}`)}
          </p>
        ) : null}
      </section>
    </div>
  );
}
