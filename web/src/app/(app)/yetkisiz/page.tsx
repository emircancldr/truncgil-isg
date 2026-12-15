import { ArrowLeft, ShieldOff } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { GlassCard } from "@/components/liquid-glass";

export const metadata: Metadata = { title: "Erişim yok" };

/** Shown in place of a screen outside the user's permissions (proxy.ts rewrites to it). */
export default function ForbiddenPage() {
  const t = useTranslations("forbidden");
  return (
    <div className="mx-auto mt-10 max-w-lg">
      <GlassCard className="flex animate-rise-in flex-col items-start gap-4 rounded-[28px] p-8">
        <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldOff className="size-6" aria-hidden />
        </span>
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("body")}</p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
      </GlassCard>
    </div>
  );
}
