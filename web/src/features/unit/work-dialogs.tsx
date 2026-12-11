"use client";

import {
  assignWorkOrder,
  getGetWorkOrderQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getListMyTeamsQueryKey,
  getSearchWorkOrdersQueryKey,
  returnWorkOrder,
  useGetWorkOrder,
  type Team,
  type WorkOrderSummary,
} from "@isg/api-client";
import type { QueryKey } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";

import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { describeError, ifMatch } from "@/features/isg/command-error";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { Field, input } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";
import { cn } from "@/lib/utils";

export type Target = WorkOrderSummary & { id: string };
export type WorkDialogState = { kind: "assign" | "return"; workOrder: Target; open: boolean };
/** Whether the manager's teams are known yet: an empty list means no members only when ready. */
export type TeamStatus = "loading" | "error" | "ready";

/** Everything an assignment or a return changes: the lists, the team's load and the record. */
function unitWorkKeys(id: string): readonly QueryKey[] {
  return [
    getSearchWorkOrdersQueryKey(),
    getListMyTeamsQueryKey(),
    getGetWorkOrderQueryKey(id),
    getGetWorkOrderTimelineQueryKey(id),
  ];
}

/**
 * The dialog the unit list opens on a work order. It keeps the last work order while it closes,
 * so the pane does not empty as it fades.
 */
export function WorkDialog({
  state,
  team,
  teamStatus,
  onClose,
}: {
  state: WorkDialogState | null;
  team: Team | undefined;
  teamStatus: TeamStatus;
  onClose: () => void;
}) {
  return (
    <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : onClose())}>
      <GlassDialogContent>
        {state?.kind === "assign" ? (
          <AssignForm
            key={state.workOrder.id}
            workOrder={state.workOrder}
            team={team}
            teamStatus={teamStatus}
            onDone={onClose}
          />
        ) : null}
        {state?.kind === "return" ? (
          <ReturnForm key={state.workOrder.id} workOrder={state.workOrder} onDone={onClose} />
        ) : null}
      </GlassDialogContent>
    </GlassDialog>
  );
}

/**
 * The summary in the list has no version, and a command must name the version it changes, so
 * the form reads the work order itself; a change since then is refused with a 409.
 */
function useCurrent(workOrder: Target) {
  const result = useGetWorkOrder(workOrder.id);
  return {
    current: result.data?.data,
    loadError: result.error ? describeError(result.error) : null,
  };
}

function AssignForm({
  workOrder,
  team,
  teamStatus,
  onDone,
}: {
  workOrder: Target;
  team: Team | undefined;
  teamStatus: TeamStatus;
  onDone: () => void;
}) {
  const t = useTranslations("unit.assign");
  const load = useTranslations("unit.team");
  const { current, loadError } = useCurrent(workOrder);
  const [choice, setChoice] = useState("");
  const assign = useCommand({
    send: (assigneeId: string) =>
      assignWorkOrder(workOrder.id, { assigneeId }, { headers: ifMatch(current?.version) }),
    refresh: unitWorkKeys(workOrder.id),
    onDone,
  });
  const members = team?.members ?? [];
  const holder = current ? current.assigneeId : workOrder.assigneeId;
  const reassign = (current?.status ?? workOrder.status) === "ASSIGNED";

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (current && choice) void assign.run(choice);
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-4">
      <Heading title={reassign ? t("reassignTitle") : t("title")} workOrder={workOrder} />
      {teamStatus === "error" ? (
        <p role="alert" className="text-sm text-destructive">
          {load("loadError")}
        </p>
      ) : teamStatus === "loading" ? (
        <p className="text-sm text-muted-foreground">{t("teamLoading")}</p>
      ) : members.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noMembers")}</p>
      ) : (
        <fieldset className="flex min-h-0 flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">{t("members")}</legend>
          <div className="-mx-1 flex max-h-[45dvh] flex-col gap-2 overflow-y-auto px-1 py-0.5">
            {members.map((member) => {
              const id = member.userId ?? "";
              const holds = id === holder;
              return (
                <label
                  key={id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border border-border/60 px-3.5 py-2.5 transition-colors",
                    choice === id && "border-primary/50 bg-primary/8",
                    holds && "cursor-not-allowed opacity-60",
                  )}
                >
                  <input
                    type="radio"
                    name="assignee"
                    value={id}
                    checked={choice === id}
                    disabled={holds}
                    onChange={() => setChoice(id)}
                    className="size-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{member.fullName}</span>
                    {holds || member.title ? (
                      <span className="block truncate text-xs text-muted-foreground">
                        {holds ? t("current") : member.title}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {load("active", { count: member.activeWorkOrders ?? 0 })}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {current ? null : loadError ? null : (
        <p className="text-xs text-muted-foreground">{t("loading")}</p>
      )}
      <CommandAlert error={assign.error ?? loadError} />
      <Footer
        cancel={t("cancel")}
        submit={assign.pending ? t("sending") : t("submit")}
        disabled={!current || !choice || assign.pending}
      />
    </form>
  );
}

function ReturnForm({ workOrder, onDone }: { workOrder: Target; onDone: () => void }) {
  const t = useTranslations("unit.return");
  const { current, loadError } = useCurrent(workOrder);
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const back = useCommand({
    send: (text: string) =>
      returnWorkOrder(workOrder.id, { reason: text }, { headers: ifMatch(current?.version) }),
    refresh: unitWorkKeys(workOrder.id),
    onDone,
  });
  const missing = touched && !reason.trim();

  const send = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (current && reason.trim()) void back.run(reason.trim());
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-4" noValidate>
      <Heading title={t("title")} workOrder={workOrder} />
      <Field
        label={t("reason")}
        htmlFor="return-reason"
        hint={t("hint")}
        error={missing ? t("reasonRequired") : null}
      >
        <textarea
          id="return-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={1000}
          rows={4}
          aria-invalid={missing || undefined}
          className={cn(input, "resize-none py-2.5 leading-relaxed")}
        />
      </Field>
      <CommandAlert error={back.error ?? loadError} />
      <Footer
        cancel={t("cancel")}
        submit={back.pending ? t("sending") : t("submit")}
        disabled={!current || back.pending}
      />
    </form>
  );
}

function Heading({ title, workOrder }: { title: ReactNode; workOrder: Target }) {
  return (
    <>
      <GlassDialogTitle>{title}</GlassDialogTitle>
      <GlassDialogDescription>
        <span className="font-mono text-xs font-semibold">{workOrder.woNo}</span> {workOrder.title}
      </GlassDialogDescription>
    </>
  );
}

function Footer({
  cancel,
  submit,
  disabled,
}: {
  cancel: string;
  submit: string;
  disabled: boolean;
}) {
  return (
    <GlassDialogFooter>
      <GlassDialogClose>{cancel}</GlassDialogClose>
      <GlassDialogClose type="submit" variant="solid" disabled={disabled}>
        {submit}
      </GlassDialogClose>
    </GlassDialogFooter>
  );
}
