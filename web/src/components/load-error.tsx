"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";

import { GlassButton } from "@/components/liquid-glass";

type Props = {
  /** What did not load, in the screen's own words. */
  message: string;
  /** Asks again; leave it out where trying again cannot help, such as a record that is gone. */
  onRetry?: () => void;
  /** The request is on its way again: the button waits for it. */
  retrying?: boolean;
};

/**
 * Data that did not arrive: said where the list or record would be, announced to screen
 * readers, with a way to try again. A screen shows this instead of its "nothing here yet"
 * message, which would be wrong while the real answer is unknown.
 */
export function LoadError({ message, onRetry, retrying = false }: Props) {
  const t = useTranslations("loadError");
  return (
    <div
      role="alert"
      className="flex animate-rise-in flex-wrap items-center gap-3 rounded-[22px] border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm"
    >
      <TriangleAlert className="size-5 shrink-0 text-destructive" aria-hidden />
      <p className="min-w-40 flex-1">{message}</p>
      {onRetry ? (
        <GlassButton
          type="button"
          size="sm"
          onClick={onRetry}
          disabled={retrying}
          icon={
            <RotateCw className={retrying ? "motion-safe:animate-spin" : undefined} aria-hidden />
          }
        >
          {retrying ? t("retrying") : t("retry")}
        </GlassButton>
      ) : null}
    </div>
  );
}
