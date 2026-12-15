"use client";

import { ArrowLeft, RotateCw, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect } from "react";

import { GlassButton, GlassCard } from "@/components/liquid-glass";

type Props = {
  error: unknown;
  /** Fetches the screen again and draws it; Next.js hands this to an error boundary. */
  retry: () => void;
};

/**
 * What an error boundary shows when a screen breaks: an apology in plain words, a way to try
 * again and a way home. The server hides its errors' details behind a digest; showing it lets
 * support find the matching line in the server's log.
 */
export function ErrorView({ error, retry }: Props) {
  const t = useTranslations("error");
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <GlassCard className="flex w-full max-w-lg animate-rise-in flex-col items-start gap-4 rounded-[28px] p-8">
      <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h1 className="text-xl font-semibold">{t("title")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      {digest ? (
        <p className="font-mono text-xs text-muted-foreground">{t("code", { digest })}</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <GlassButton type="button" onClick={retry} icon={<RotateCw aria-hidden />}>
          {t("retry")}
        </GlassButton>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
      </div>
    </GlassCard>
  );
}
