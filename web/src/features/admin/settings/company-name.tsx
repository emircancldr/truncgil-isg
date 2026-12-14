"use client";

import type { SettingView } from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { Field, input } from "@/features/isg/triage/form-parts";
import { cn } from "@/lib/utils";

import { useSetting } from "./use-setting";

export function CompanyName({ setting }: { setting: SettingView }) {
  const t = useTranslations("admin.settings");
  const current = String(setting.value ?? "");
  const [state, setState] = useState({ text: current, version: setting.version });
  const [saved, setSaved] = useState(false);
  // A newer version on the server, after saving or after a conflict, replaces what was typed.
  if (state.version !== setting.version) {
    setState({ text: current, version: setting.version });
  }
  const save = useSetting(setting, () => setSaved(true));
  const changed = state.text.trim() !== current;
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (changed) void save.run(state.text.trim());
  };

  return (
    <form onSubmit={send} noValidate className="flex flex-col gap-3">
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_8rem]">
        <Field label={t("company.name")} htmlFor="company-name">
          <input
            id="company-name"
            value={state.text}
            maxLength={100}
            autoComplete="organization"
            placeholder={t("company.namePlaceholder")}
            onChange={(e) => {
              setSaved(false);
              setState((old) => ({ ...old, text: e.target.value }));
            }}
            className={cn(input, "h-11")}
          />
        </Field>
        <GlassButton
          type="submit"
          size="md"
          material="tinted"
          disabled={!changed || save.pending}
          className="w-full bg-primary text-primary-foreground"
        >
          {save.pending ? t("saving") : saved && !changed ? t("saved") : t("save")}
        </GlassButton>
      </div>
      <CommandAlert error={save.error} />
    </form>
  );
}
