"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

/** First login: why the password must change. Otherwise: what changing it does, and a way back. */
export function PasswordSubtitle() {
  const t = useTranslations("auth.password");
  const forced = useSearchParams().has("ilk");
  return (
    <div className="-mt-4 mb-6 flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {forced ? t("subtitle") : t("voluntarySubtitle")}
      </p>
      {forced ? null : (
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
      )}
    </div>
  );
}
