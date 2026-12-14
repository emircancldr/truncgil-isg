"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { GlassButton } from "@/components/liquid-glass";

type Props = {
  /** Zero-based. */
  page: number;
  pages: number;
  onChange: (page: number) => void;
};

/** Previous and next page of a list; hidden when everything fits on one page. */
export function Pager({ page, pages, onChange }: Props) {
  const t = useTranslations("admin.table");
  if (pages <= 1) {
    return null;
  }
  return (
    <nav className="flex items-center justify-center gap-3" aria-label={t("pages")}>
      <GlassButton
        type="button"
        size="md"
        disabled={page <= 0}
        onClick={() => onChange(page - 1)}
        icon={<ChevronLeft aria-hidden />}
        aria-label={t("previous")}
      />
      <span className="text-sm text-muted-foreground tabular-nums">
        {t("page", { page: page + 1, pages })}
      </span>
      <GlassButton
        type="button"
        size="md"
        disabled={page >= pages - 1}
        onClick={() => onChange(page + 1)}
        icon={<ChevronRight aria-hidden />}
        aria-label={t("next")}
      />
    </nav>
  );
}
