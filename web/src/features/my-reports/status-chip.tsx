import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  SUBMITTED: "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  UNDER_REVIEW: "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  CONVERTED: "bg-brand-orange/12 text-brand-orange ring-brand-orange/25",
  DUPLICATE: "bg-violet-500/12 text-violet-700 ring-violet-500/25 dark:text-violet-300",
  REJECTED: "bg-foreground/8 text-muted-foreground ring-foreground/15",
  CLOSED: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
};

export function StatusChip({ status, className }: { status?: string; className?: string }) {
  const t = useTranslations("myReports.status");
  if (!status) {
    return null;
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        STYLES[status] ?? STYLES.REJECTED,
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {t.has(status) ? t(status) : status}
    </span>
  );
}
