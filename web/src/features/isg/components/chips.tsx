import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const chip =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1";

const PRIORITY: Record<string, string> = {
  P1: "bg-red-500/12 text-red-700 ring-red-500/30 dark:text-red-300",
  P2: "bg-orange-500/12 text-orange-700 ring-orange-500/30 dark:text-orange-300",
  P3: "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  P4: "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
};

/** P1–P4 with the SLA name (Kritik, Yüksek, Orta, Düşük). */
export function PriorityChip({ priority, className }: { priority?: string; className?: string }) {
  const t = useTranslations("isg.priority");
  if (!priority) {
    return null;
  }
  return (
    <span className={cn(chip, PRIORITY[priority] ?? PRIORITY.P4, className)}>
      <span className="font-mono">{priority}</span>
      {t.has(priority) ? t(priority) : null}
    </span>
  );
}

const WORK_ORDER: Record<string, string> = {
  OPEN: "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  ASSIGNED: "bg-indigo-500/12 text-indigo-700 ring-indigo-500/25 dark:text-indigo-300",
  IN_PROGRESS: "bg-brand-orange/12 text-brand-orange ring-brand-orange/25",
  ON_HOLD: "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
  RESOLVED: "bg-violet-500/12 text-violet-700 ring-violet-500/25 dark:text-violet-300",
  RETURNED: "bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:text-rose-300",
  CLOSED: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  CANCELLED: "bg-foreground/8 text-muted-foreground ring-foreground/15",
};

export function WorkOrderStatusChip({
  status,
  className,
}: {
  status?: string;
  className?: string;
}) {
  const t = useTranslations("isg.workOrderStatus");
  if (!status) {
    return null;
  }
  return (
    <span className={cn(chip, WORK_ORDER[status] ?? WORK_ORDER.CANCELLED, className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {t.has(status) ? t(status) : status}
    </span>
  );
}
