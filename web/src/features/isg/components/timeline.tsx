"use client";

import { useGetReportTimeline, useGetWorkOrderTimeline, type TimelineEntry } from "@isg/api-client";
import { useFormatter, useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

const LIMIT = 100;

type Props = { subject: "report" | "workOrder"; id: string; className?: string };

/** Everything that happened to a report or a work order, oldest first. */
export function Timeline({ subject, id, className }: Props) {
  const report = useGetReportTimeline(
    id,
    { limit: LIMIT },
    { query: { enabled: subject === "report" } },
  );
  const workOrder = useGetWorkOrderTimeline(
    id,
    { limit: LIMIT },
    { query: { enabled: subject === "workOrder" } },
  );
  const query = subject === "report" ? report : workOrder;
  const t = useTranslations("isg.timeline");

  if (query.isPending) {
    return (
      <div className={cn("flex flex-col gap-3", className)} aria-hidden>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-xl bg-foreground/5" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return <p className="text-sm text-destructive">{t("loadError")}</p>;
  }
  const entries = query.data.data.items ?? [];
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }
  return (
    <ol className={cn("relative flex flex-col gap-4 pl-5", className)}>
      <span className="absolute top-2 bottom-2 left-[5px] w-px bg-border" aria-hidden />
      {entries.map((entry) => (
        <TimelineItem key={entry.id} entry={entry} />
      ))}
    </ol>
  );
}

const TONE: Record<string, string> = {
  REJECT: "bg-destructive",
  CANCEL: "bg-destructive",
  CLOSE: "bg-emerald-500",
  VERIFY: "bg-emerald-500",
  CONVERT: "bg-brand-orange",
  CREATE: "bg-brand-orange",
};

function TimelineItem({ entry }: { entry: TimelineEntry }) {
  const t = useTranslations("isg.timeline");
  const format = useFormatter();
  const type = entry.eventType ?? "";
  const action = type.replace(/^(REPORT|WORK_ORDER)_/, "");
  const tone = type.startsWith("SLA_") ? "bg-amber-500" : (TONE[action] ?? "bg-primary/70");
  const details = entry.details ?? {};
  const note = details.reason ?? details.resolutionNote ?? details.note;
  const label = t.has(`events.${type}`) ? t(`events.${type}`) : type;

  return (
    <li className="relative">
      <span
        className={cn("absolute top-1.5 -left-5 size-[11px] rounded-full ring-4 ring-card", tone)}
        aria-hidden
      />
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">
        {entry.actorName ?? t("system")}
        {entry.occurredAt ? (
          <>
            {" · "}
            <time dateTime={entry.occurredAt}>
              {format.dateTime(new Date(entry.occurredAt), {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </>
        ) : null}
      </p>
      {details.woNo ? (
        <p className="mt-1 font-mono text-xs text-muted-foreground">{details.woNo}</p>
      ) : null}
      {note ? <p className="mt-1 rounded-xl bg-foreground/5 px-3 py-2 text-sm">{note}</p> : null}
    </li>
  );
}
