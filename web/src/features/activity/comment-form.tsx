"use client";

import {
  commentOnReport,
  commentOnWorkOrder,
  getGetReportTimelineQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getListReportCommentsQueryKey,
  getListWorkOrderCommentsQueryKey,
} from "@isg/api-client";
import { SendHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent, type KeyboardEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { input } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";
import { cn } from "@/lib/utils";

import type { Subject } from "./timeline";

const MAX = 2000;

/** Adds a comment to a report or a work order; it appears in the history above. */
export function CommentForm({ subject, id }: { subject: Subject; id: string }) {
  const t = useTranslations("activity.comments");
  const field = useId();
  const [body, setBody] = useState("");
  const [touched, setTouched] = useState(false);
  const report = subject === "report";
  const comment = useCommand({
    send: (text: string) =>
      report ? commentOnReport(id, { body: text }) : commentOnWorkOrder(id, { body: text }),
    refresh: report
      ? [getGetReportTimelineQueryKey(id), getListReportCommentsQueryKey(id)]
      : [getGetWorkOrderTimelineQueryKey(id), getListWorkOrderCommentsQueryKey(id)],
    onDone: () => {
      setBody("");
      setTouched(false);
    },
  });
  const missing = touched && !body.trim();

  const send = (event?: FormEvent) => {
    event?.preventDefault();
    setTouched(true);
    if (body.trim() && !comment.pending) void comment.run(body.trim());
  };
  // Cmd/Ctrl+Enter sends, as in most chat boxes; Enter alone starts a new line.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) send();
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-2" noValidate>
      <label htmlFor={field} className="sr-only">
        {t("label")}
      </label>
      <textarea
        id={field}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={t("placeholder")}
        maxLength={MAX}
        rows={2}
        aria-invalid={missing || undefined}
        aria-describedby={`${field}-hint`}
        className={cn(input, "resize-none py-2.5 leading-relaxed")}
      />
      <div className="flex items-center justify-between gap-3">
        <p
          id={`${field}-hint`}
          className={cn("text-xs", missing ? "text-destructive" : "text-muted-foreground")}
        >
          {missing ? t("required") : t("hint")}
        </p>
        <GlassButton
          type="submit"
          size="sm"
          material="tinted"
          disabled={comment.pending}
          icon={<SendHorizontal aria-hidden />}
          iconPosition="end"
          className="shrink-0 bg-primary text-primary-foreground"
        >
          {comment.pending ? t("sending") : t("send")}
        </GlassButton>
      </div>
      <CommandAlert error={comment.error} />
    </form>
  );
}
