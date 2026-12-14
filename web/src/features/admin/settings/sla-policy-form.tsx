"use client";

import {
  getListAdminSlaPoliciesQueryKey,
  getListSlaPoliciesQueryKey,
  updateSlaPolicy,
  type SlaPolicyView,
  type UpdateSlaPolicy,
} from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { ifMatch } from "@/features/isg/command-error";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { PriorityChip } from "@/features/isg/components/chips";
import { DURATION_UNITS, type DurationUnit } from "@/features/isg/duration";
import { input } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";
import { cn } from "@/lib/utils";

import { problemOf, toMinutes, typed, type Typed } from "./sla-terms";

const REFRESH = [getListAdminSlaPoliciesQueryKey(), getListSlaPoliciesQueryKey()];

export function SlaPolicyForm({ policy }: { policy: SlaPolicyView }) {
  const t = useTranslations("admin.settings");
  const { responseMinutes = 0, resolutionMinutes = 0, priority = "", version } = policy;
  const fresh = () => ({
    version,
    response: typed(responseMinutes),
    resolution: typed(resolutionMinutes),
  });
  const [terms, setTerms] = useState(fresh);
  const [saved, setSaved] = useState(false);
  // A newer version on the server, after saving or after a conflict, replaces what was typed.
  if (terms.version !== version) {
    setTerms(fresh());
  }
  const save = useCommand({
    send: (body: UpdateSlaPolicy) =>
      updateSlaPolicy(policy.id ?? "", body, { headers: ifMatch(version) }),
    refresh: REFRESH,
    onDone: () => setSaved(true),
  });

  const response = toMinutes(terms.response);
  const resolution = toMinutes(terms.resolution);
  const problem = problemOf(response, resolution);
  const changed = response !== responseMinutes || resolution !== resolutionMinutes;
  const change = (name: "response" | "resolution", value: Typed) => {
    setSaved(false);
    setTerms((old) => ({ ...old, [name]: value }));
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (response !== undefined && resolution !== undefined && !problem) {
      void save.run({ responseMinutes: response, resolutionMinutes: resolution });
    }
  };

  return (
    <form onSubmit={send} noValidate aria-label={priority} className="flex flex-col gap-3 py-4">
      <div className="grid items-end gap-3 sm:grid-cols-[7rem_1fr_1fr_8rem]">
        <PriorityChip priority={priority} className="w-fit sm:mb-2.5" />
        {(["response", "resolution"] as const).map((name) => (
          <DurationField
            key={name}
            label={t(`sla.${name}`)}
            priority={priority}
            value={terms[name]}
            onChange={(value) => change(name, value)}
          />
        ))}
        <GlassButton
          type="submit"
          size="md"
          material="tinted"
          disabled={!changed || problem !== null || save.pending}
          className="w-full bg-primary text-primary-foreground"
        >
          {save.pending ? t("saving") : saved && !changed ? t("saved") : t("save")}
        </GlassButton>
      </div>
      {problem ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {t(`sla.invalid.${problem}`)}
        </p>
      ) : null}
      <CommandAlert error={save.error} />
    </form>
  );
}

function DurationField({
  label,
  priority,
  value,
  onChange,
}: {
  label: string;
  priority: string;
  value: Typed;
  onChange: (value: Typed) => void;
}) {
  const t = useTranslations("admin.settings.sla");
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium" aria-hidden>
        {label}
      </span>
      <div className="grid grid-cols-[1fr_1.2fr] gap-2">
        <input
          inputMode="numeric"
          maxLength={7}
          autoComplete="off"
          aria-label={t("amount", { priority, what: label })}
          aria-invalid={toMinutes(value) === undefined || undefined}
          value={value.amount}
          onChange={(e) => onChange({ ...value, amount: e.target.value })}
          className={cn(input, "h-11")}
        />
        <select
          aria-label={t("unit", { priority, what: label })}
          value={value.unit}
          onChange={(e) => onChange({ ...value, unit: e.target.value as DurationUnit })}
          className={cn(input, "h-11")}
        >
          {DURATION_UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {t(`units.${unit}`)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
