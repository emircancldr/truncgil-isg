"use client";

import {
  useGetReportTimeline,
  useGetWorkOrderTimeline,
  useListReportComments,
  useListWorkOrderComments,
  type CommentView,
  type TimelineEntry,
} from "@isg/api-client";
import { MessageSquare } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo } from "react";

import { cn } from "@/lib/utils";

import { CommentForm } from "./comment-form";

const LIMIT = 100;

export type Subject = "report" | "workOrder";
type Props = {
  subject: Subject;
  id: string;
  /** Show the box to add a comment under the history (default true). */
  commentable?: boolean;
  className?: string;
};

/**
 * Everything that happened to a report or a work order, oldest first, with the comments in
 * their place, and a box to add one. Anyone who can see the record can read and write them.
 */
export function Timeline({ subject, id, commentable = true, className }: Props) {
  const report = subject === "report";
  const reportTimeline = useGetReportTimeline(id, { limit: LIMIT }, { query: { enabled: report } });
  const workOrderTimeline = useGetWorkOrderTimeline(
    id,
    { limit: LIMIT },
    { query: { enabled: !report } },
  );
  const reportComments = useListReportComments(
    id,
    { limit: LIMIT },
    { query: { enabled: report } },
  );
  const workOrderComments = useListWorkOrderComments(
    id,
    { limit: LIMIT },
    { query: { enabled: !report } },
  );
  const query = report ? reportTimeline : workOrderTimeline;
  const commentPage = (report ? reportComments : workOrderComments).data?.data;
  const comments = useMemo(
    () => new Map((commentPage?.items ?? []).map((c) => [c.id, c])),
    [commentPage],
  );
  const t = useTranslations("activity");

  let history: React.ReactNode;
  if (query.isPending) {
    history = (
      <div className="flex flex-col gap-3" aria-hidden>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-xl bg-foreground/5" />
        ))}
      </div>
    );
  } else if (query.isError) {
    history = <p className="text-sm text-destructive">{t("loadError")}</p>;
  } else {
    const entries = query.data.data.items ?? [];
    history =
      entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ol className="relative flex flex-col gap-4 pl-5">
          <span className="absolute top-2 bottom-2 left-[5px] w-px bg-border" aria-hidden />
          {entries.map((entry) => (
            <TimelineItem
              key={entry.id}
              entry={entry}
              comment={
                entry.eventType === "COMMENT"
                  ? (comments.get(entry.details?.commentId) ?? null)
                  : undefined
              }
            />
          ))}
        </ol>
      );
  }

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {history}
      {commentable ? <CommentForm subject={subject} id={id} /> : null}
    </div>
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

/**
 * One event. A comment shows its text in a bubble; `null` means the comment is not among the
 * ones loaded, `undefined` that the entry is not a comment.
 */
function TimelineItem({
  entry,
  comment,
}: {
  entry: TimelineEntry;
  comment: CommentView | null | undefined;
}) {
  const t = useTranslations("activity");
  const format = useFormatter();
  const type = entry.eventType ?? "";
  const action = type.replace(/^(REPORT|WORK_ORDER)_/, "");
  const isComment = comment !== undefined;
  const tone = type.startsWith("SLA_") ? "bg-amber-500" : (TONE[action] ?? "bg-primary/70");
  const details = entry.details ?? {};
  const note = details.reason ?? details.resolutionNote ?? details.note;
  const label = t.has(`events.${type}`) ? t(`events.${type}`) : type;
  const when = entry.occurredAt ? (
    <time dateTime={entry.occurredAt}>
      {format.dateTime(new Date(entry.occurredAt), { dateStyle: "medium", timeStyle: "short" })}
    </time>
  ) : null;

  if (isComment) {
    return (
      <li className="relative">
        <span
          className="absolute top-1 -left-[22px] grid size-[15px] place-items-center rounded-full bg-card text-primary-text ring-4 ring-card"
          aria-hidden
        >
          <MessageSquare className="size-3" />
        </span>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{entry.actorName ?? t("system")}</span>
          {when ? <> · {when}</> : null}
        </p>
        <p
          className={cn(
            "mt-1 rounded-2xl rounded-tl-md bg-primary/8 px-3 py-2 text-sm whitespace-pre-line",
            !comment && "text-muted-foreground italic",
          )}
        >
          {comment?.body ?? t("comments.missing")}
        </p>
      </li>
    );
  }

  return (
    <li className="relative">
      <span
        className={cn("absolute top-1.5 -left-5 size-[11px] rounded-full ring-4 ring-card", tone)}
        aria-hidden
      />
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">
        {entry.actorName ?? t("system")}
        {when ? <> · {when}</> : null}
      </p>
      {details.woNo ? (
        <p className="mt-1 font-mono text-xs text-muted-foreground">{details.woNo}</p>
      ) : null}
      {note ? <p className="mt-1 rounded-xl bg-foreground/5 px-3 py-2 text-sm">{note}</p> : null}
    </li>
  );
}
