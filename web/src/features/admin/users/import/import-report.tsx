import type { RowError } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { GlassCard } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

/** The API lists at most this many problems; the downloaded report has all of them. */
const MAX_LISTED = 100;

export function Counts({
  items,
}: {
  items: { label: string; value: number; tone?: "good" | "bad" }[];
}) {
  return (
    <dl className="grid animate-rise-in grid-cols-3 gap-3">
      {items.map(({ label, value, tone }) => (
        <GlassCard key={label} className="flex flex-col-reverse rounded-[22px] p-4">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "text-2xl font-semibold tabular-nums",
              tone === "good" && "text-emerald-700 dark:text-emerald-300",
              tone === "bad" && "text-destructive",
            )}
          >
            {value}
          </dd>
        </GlassCard>
      ))}
    </dl>
  );
}

/** The rows that are skipped and why, with their numbers as Excel shows them. */
export function RowErrors({ errors, title }: { errors: RowError[]; title: string }) {
  const t = useTranslations("admin.import");
  if (errors.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-2 rounded-[22px] border border-destructive/25 bg-destructive/5 p-4">
      <h2 className="text-sm font-semibold text-destructive">{title}</h2>
      <ul
        tabIndex={0}
        aria-label={title}
        className="flex max-h-60 flex-col gap-1.5 overflow-y-auto rounded text-sm focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        {errors.map(({ row, employeeNo, message }, i) => (
          <li key={i} className="flex flex-wrap gap-x-2">
            <span className="font-semibold tabular-nums">{t("errors.row", { row: row ?? 0 })}</span>
            {employeeNo ? <span className="font-mono text-xs leading-5">{employeeNo}</span> : null}
            <span>{message}</span>
          </li>
        ))}
      </ul>
      {errors.length >= MAX_LISTED ? (
        <p className="text-xs text-muted-foreground">{t("errors.more", { count: MAX_LISTED })}</p>
      ) : null}
    </section>
  );
}
