import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Backdrop } from "@/components/brand/backdrop";
import { CarnationMark } from "@/components/brand/carnation-mark";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <main className="relative grid min-h-dvh place-items-center px-4">
      <Backdrop />
      <div className="flex max-w-md flex-col items-center gap-5 text-center">
        <CarnationMark className="size-24" />
        <p className="bg-gradient-to-r from-brand-red to-brand-orange bg-clip-text text-7xl font-extrabold tracking-tight text-transparent">
          404
        </p>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("body")}</p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-text hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("back")}
        </Link>
      </div>
    </main>
  );
}
