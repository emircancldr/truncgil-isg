"use client";

import type { SettingView } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { CommandAlert } from "@/features/isg/components/command-alert";
import { Field, input } from "@/features/isg/triage/form-parts";
import { cn } from "@/lib/utils";

import { useSetting } from "./use-setting";

/** The modes this server offers; while that is only "off", there is nothing to choose. */
export function AiMode({ setting }: { setting: SettingView }) {
  const t = useTranslations("admin.settings.ai");
  const save = useSetting(setting);
  const options = setting.options ?? [];
  return (
    <div className="flex max-w-sm flex-col gap-2 pt-3">
      <Field
        label={t("mode")}
        htmlFor="ai-mode"
        hint={options.length === 1 ? t("onlyOff") : undefined}
      >
        <select
          id="ai-mode"
          value={String(setting.value)}
          disabled={options.length < 2 || save.pending}
          onChange={(e) => void save.run(e.target.value)}
          className={cn(input, "h-11 disabled:opacity-70")}
        >
          {options.map((mode) => (
            <option key={mode} value={mode}>
              {t.has(`modes.${mode}`) ? t(`modes.${mode}`) : mode}
            </option>
          ))}
        </select>
      </Field>
      <CommandAlert error={save.error} />
    </div>
  );
}
