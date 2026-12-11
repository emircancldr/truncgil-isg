"use client";

import { Clock } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

import { waitingLevel, waitingParts } from "../waiting";

const TONE = {
  fresh: "text-muted-foreground",
  aging: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  late: "bg-destructive/10 text-destructive",
} as const;

/** How long the report has waited, coloured once it needs attention. */
export function WaitingTime({ createdAt }: { createdAt?: string }) {
  const t = useTranslations("isg.queue.waited");
  const format = useFormatter();
  if (!createdAt) {
    return null;
  }
  const level = waitingLevel(createdAt);
  const { value, unit } = waitingParts(createdAt);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
        TONE[level],
      )}
      title={format.dateTime(new Date(createdAt), { dateStyle: "long", timeStyle: "short" })}
    >
      <Clock className="size-3.5" aria-hidden />
      {t(unit, { count: value })}
    </span>
  );
}
