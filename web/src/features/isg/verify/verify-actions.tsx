"use client";

import {
  cancelWorkOrder,
  reopenWorkOrder,
  verifyWorkOrder,
  type WorkOrderDetail,
} from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { GlassTabs } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

import { ifMatch } from "../command-error";
import { CommandAlert } from "../components/command-alert";
import { Field, input, SubmitButton } from "../triage/form-parts";
import { useCommand } from "../use-command";

import { workOrderKeys } from "./keys";

type Decision = "verify" | "reopen" | "cancel";
type Target = WorkOrderDetail & { id: string };

/**
 * The specialist's answer to a finished repair: accept it and close the work order with its
 * reports, send it back to the same person with a reason, or cancel the work order.
 */
export function VerifyActions({ workOrder }: { workOrder: Target }) {
  const t = useTranslations("isg.verify.actions");
  const [decision, setDecision] = useState<Decision>("verify");
  const options = { headers: ifMatch(workOrder.version) };
  const refresh = workOrderKeys(workOrder);

  const verify = useCommand({ send: () => verifyWorkOrder(workOrder.id, options), refresh });
  const reopen = useCommand({
    send: (reason: string) => reopenWorkOrder(workOrder.id, { reason }, options),
    refresh,
  });
  const cancel = useCommand({
    send: (reason: string) => cancelWorkOrder(workOrder.id, { reason }, options),
    refresh,
  });

  return (
    <div className="flex flex-col gap-4">
      <GlassTabs<Decision>
        aria-label={t("decision")}
        value={decision}
        onValueChange={setDecision}
        size="md"
        className="w-full [&>*]:flex-1"
        options={[
          { value: "verify", label: t("tabs.verify") },
          { value: "reopen", label: t("tabs.reopen") },
          { value: "cancel", label: t("tabs.cancel") },
        ]}
      />
      {decision === "verify" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify.run(undefined);
          }}
          className="flex flex-col gap-4"
        >
          <p className="text-sm text-muted-foreground">{t("verifyBody")}</p>
          <CommandAlert error={verify.error} />
          <SubmitButton pending={verify.pending}>
            {verify.pending ? t("sending") : t("verify")}
          </SubmitButton>
        </form>
      ) : null}
      {decision === "reopen" ? (
        <ReasonForm
          id="reopen-reason"
          label={t("reopenReason")}
          hint={t("reopenHint")}
          submit={t("reopen")}
          command={reopen}
        />
      ) : null}
      {decision === "cancel" ? (
        <ReasonForm
          id="cancel-reason"
          label={t("cancelReason")}
          hint={t("cancelHint")}
          submit={t("cancel")}
          command={cancel}
          destructive
        />
      ) : null}
    </div>
  );
}

function ReasonForm({
  id,
  label,
  hint,
  submit,
  command,
  destructive = false,
}: {
  id: string;
  label: string;
  hint: string;
  submit: string;
  command: ReturnType<typeof useCommand<string, unknown>>;
  destructive?: boolean;
}) {
  const t = useTranslations("isg.verify.actions");
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const missing = touched && !reason.trim();

  const send = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (reason.trim()) void command.run(reason.trim());
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-4" noValidate>
      <Field label={label} htmlFor={id} hint={hint} error={missing ? t("reasonRequired") : null}>
        <textarea
          id={id}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={1000}
          rows={4}
          aria-invalid={missing || undefined}
          className={cn(input, "resize-none py-2.5 leading-relaxed")}
        />
      </Field>
      <CommandAlert error={command.error} />
      <SubmitButton pending={command.pending} tone={destructive ? "destructive" : "primary"}>
        {command.pending ? t("sending") : submit}
      </SubmitButton>
    </form>
  );
}
