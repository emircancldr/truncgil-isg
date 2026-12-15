"use client";

import { useTranslations } from "next-intl";

import { GlassButton, GlassCard } from "@/components/liquid-glass";

/** Appears once users are picked; offers everyone the filter matches when that is more. */
export function SelectionBar({
  count,
  total,
  onSelectAll,
  onClear,
  onAssign,
}: {
  count: number;
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  onAssign: () => void;
}) {
  const t = useTranslations("admin.users.select");
  const link = "rounded text-sm font-medium text-primary-text hover:underline";
  return (
    <GlassCard className="flex animate-rise-in flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl px-5 py-3">
      <p role="status" className="text-sm font-semibold">
        {t("count", { count })}
      </p>
      {count < total ? (
        <button type="button" onClick={onSelectAll} className={link}>
          {t("all", { count: total })}
        </button>
      ) : null}
      <button type="button" onClick={onClear} className={link}>
        {t("clear")}
      </button>
      <GlassButton
        type="button"
        size="md"
        material="tinted"
        className="bg-primary text-primary-foreground sm:ml-auto"
        onClick={onAssign}
      >
        {t("assign")}
      </GlassButton>
    </GlassCard>
  );
}
