"use client";

import {
  getListMyTeamsQueryKey,
  holdWorkOrder,
  HoldReason,
  resolveWorkOrder,
  resumeWorkOrder,
  startWorkOrder,
  type WorkOrderDetail,
} from "@isg/api-client";
import { CircleCheck, Hourglass } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { GlassTabs } from "@/components/liquid-glass";
import { ifMatch } from "@/features/isg/command-error";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { Field, input, SubmitButton } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";
import { workOrderKeys } from "@/features/isg/verify/keys";
import { MediaPicker } from "@/features/report/components/media-picker";
import { useMedia } from "@/features/report/media/use-media";
import { cn } from "@/lib/utils";

type Task = WorkOrderDetail & { id: string };
type Step = "resolve" | "hold";

const REASONS = Object.values(HoldReason);

/** What a command on a task changes: the task, its lists and reports, and the team's load. */
function taskKeys(task: Task) {
  return [...workOrderKeys(task), getListMyTeamsQueryKey()];
}

/**
 * The next step on a task, by its state: start it (the assignee only), put it on hold with a
 * reason or resume it (the assignee or the unit manager), and finish it with photos taken after
 * the repair and a note (the assignee only).
 */
export function TaskActions({ task, meId }: { task: Task; meId: string | undefined }) {
  const t = useTranslations("tasks.actions");
  const mine = Boolean(meId) && task.assigneeId === meId;
  const [step, setStep] = useState<Step>(mine ? "resolve" : "hold");
  const headers = { headers: ifMatch(task.version) };
  const refresh = taskKeys(task);

  const start = useCommand({ send: () => startWorkOrder(task.id, headers), refresh });
  const resume = useCommand({ send: () => resumeWorkOrder(task.id, headers), refresh });

  switch (task.status) {
    case "ASSIGNED":
      return mine ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void start.run(undefined);
          }}
          className="flex flex-col gap-4"
        >
          <p className="text-sm text-muted-foreground">{t("startBody")}</p>
          <CommandAlert error={start.error} />
          <SubmitButton pending={start.pending}>
            {start.pending ? t("sending") : t("start")}
          </SubmitButton>
        </form>
      ) : (
        <Note>{t("notYours")}</Note>
      );
    case "IN_PROGRESS":
      return (
        <div className="flex flex-col gap-4">
          {mine ? (
            <GlassTabs<Step>
              aria-label={t("step")}
              value={step}
              onValueChange={setStep}
              size="md"
              className="w-full [&>*]:flex-1"
              options={[
                { value: "resolve", label: t("tabs.resolve") },
                { value: "hold", label: t("tabs.hold") },
              ]}
            />
          ) : null}
          {mine && step === "resolve" ? <ResolveForm task={task} /> : <HoldForm task={task} />}
        </div>
      );
    case "ON_HOLD":
      return (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void resume.run(undefined);
          }}
          className="flex flex-col gap-4"
        >
          <p className="text-sm text-muted-foreground">{t("resumeBody")}</p>
          <CommandAlert error={resume.error} />
          <SubmitButton pending={resume.pending}>
            {resume.pending ? t("sending") : t("resume")}
          </SubmitButton>
        </form>
      );
    case "RESOLVED":
      return (
        <Note icon={<Hourglass className="size-4 shrink-0" aria-hidden />}>{t("resolved")}</Note>
      );
    case "CLOSED":
      return (
        <Note icon={<CircleCheck className="size-4 shrink-0 text-emerald-600" aria-hidden />}>
          {t("closed")}
        </Note>
      );
    default:
      return <Note>{t("nothing")}</Note>;
  }
}

function HoldForm({ task }: { task: Task }) {
  const t = useTranslations("tasks");
  const [reason, setReason] = useState<HoldReason>("MATERIAL");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const hold = useCommand({
    send: () =>
      holdWorkOrder(
        task.id,
        { reason, note: note.trim() || undefined },
        { headers: ifMatch(task.version) },
      ),
    refresh: taskKeys(task),
  });
  const missing = touched && reason === "OTHER" && !note.trim();

  const send = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (reason !== "OTHER" || note.trim()) void hold.run(undefined);
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-4" noValidate>
      <Field label={t("actions.holdReason")} htmlFor="hold-reason">
        <select
          id="hold-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value as HoldReason)}
          className={cn(input, "h-11")}
        >
          {REASONS.map((value) => (
            <option key={value} value={value}>
              {t(`holdReasons.${value}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label={t("actions.holdNote")}
        htmlFor="hold-note"
        hint={t("actions.holdNoteHint")}
        error={missing ? t("actions.holdNoteRequired") : null}
      >
        <textarea
          id="hold-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={3}
          aria-invalid={missing || undefined}
          className={cn(input, "resize-none py-2.5 leading-relaxed")}
        />
      </Field>
      <CommandAlert error={hold.error} />
      <SubmitButton pending={hold.pending}>
        {hold.pending ? t("actions.sending") : t("actions.hold")}
      </SubmitButton>
    </form>
  );
}

function ResolveForm({ task }: { task: Task }) {
  const t = useTranslations();
  const media = useMedia("EVIDENCE");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const resolve = useCommand({
    send: (attachmentIds: string[]) =>
      resolveWorkOrder(
        task.id,
        { resolutionNote: note.trim(), attachmentIds },
        { headers: ifMatch(task.version) },
      ),
    refresh: taskKeys(task),
  });
  const uploaded = media.items.flatMap((m) =>
    m.status === "uploaded" && m.attachmentId ? [m.attachmentId] : [],
  );
  const pending = media.items.length > uploaded.length;
  const noteMissing = touched && !note.trim();
  const photoProblem = !touched
    ? null
    : pending
      ? t("tasks.actions.photosPending")
      : uploaded.length === 0
        ? t("tasks.actions.photosRequired")
        : null;

  const send = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (note.trim() && uploaded.length > 0 && !pending) void resolve.run(uploaded);
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium">{t("tasks.actions.photos")}</p>
        <MediaPicker
          items={media.items}
          onAdd={(files) => void media.add(files)}
          onRemove={media.remove}
          onRetry={media.retry}
          photosOnly
        />
        {photoProblem || media.error ? (
          <p className="text-xs font-medium text-destructive">
            {photoProblem ?? t(`report.media.errors.${media.error!}`)}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">{t("tasks.actions.photosHint")}</p>
        )}
      </div>
      <Field
        label={t("tasks.actions.resolveNote")}
        htmlFor="resolve-note"
        hint={t("tasks.actions.resolveNoteHint")}
        error={noteMissing ? t("tasks.actions.noteRequired") : null}
      >
        <textarea
          id="resolve-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={2000}
          rows={4}
          aria-invalid={noteMissing || undefined}
          className={cn(input, "resize-none py-2.5 leading-relaxed")}
        />
      </Field>
      <CommandAlert error={resolve.error} />
      <SubmitButton pending={resolve.pending || media.busy}>
        {resolve.pending ? t("tasks.actions.sending") : t("tasks.actions.resolve")}
      </SubmitButton>
    </form>
  );
}

function Note({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      {icon}
      <span>{children}</span>
    </p>
  );
}
