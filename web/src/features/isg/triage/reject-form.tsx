"use client";

import { rejectReport } from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { cn } from "@/lib/utils";

import { ifMatch } from "../command-error";
import { CommandAlert } from "../components/command-alert";
import { reportKeys } from "../review/keys";
import { useCommand } from "../use-command";

import { Field, input, SubmitButton } from "./form-parts";
import type { TriageTarget } from "./triage-actions";

const MAX = 2000;

/** Rejects the report with a reason the reporter will read (UAT-05). */
export function RejectForm({ report }: { report: TriageTarget }) {
  const t = useTranslations("isg.triage");
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const reject = useCommand({
    send: (text: string) =>
      rejectReport(report.id, { reason: text }, { headers: ifMatch(report.version) }),
    refresh: reportKeys(report.id),
  });
  const missing = touched && !reason.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (reason.trim()) void reject.run(reason.trim());
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field
        label={t("reject.reason")}
        htmlFor="reject-reason"
        hint={t("reject.hint")}
        error={missing ? t("reject.required") : null}
      >
        <textarea
          id="reject-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          maxLength={MAX}
          rows={4}
          aria-invalid={missing || undefined}
          placeholder={t("reject.placeholder")}
          className={cn(input, "resize-none py-2.5 leading-relaxed")}
        />
      </Field>
      <CommandAlert error={reject.error} />
      <SubmitButton pending={reject.pending} tone="destructive">
        {reject.pending ? t("sending") : t("reject.submit")}
      </SubmitButton>
    </form>
  );
}
