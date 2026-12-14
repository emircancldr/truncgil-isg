"use client";

import type { SettingView } from "@isg/api-client";
import { useId } from "react";

import { CommandAlert } from "@/features/isg/components/command-alert";
import { cn } from "@/lib/utils";

import { useSetting } from "./use-setting";

/** An on or off setting, saved as soon as it is switched. It shows what the server holds. */
export function SettingSwitch({
  setting,
  label,
  hint,
}: {
  setting: SettingView;
  label: string;
  hint: string;
}) {
  const id = useId();
  const save = useSetting(setting);
  const on = setting.value === true;
  return (
    <div className="flex flex-col gap-2 py-3.5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor={id} className="cursor-pointer text-sm font-medium">
            {label}
          </label>
          <p id={`${id}-hint`} className="max-w-prose text-xs text-muted-foreground">
            {hint}
          </p>
        </div>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={on}
          aria-describedby={`${id}-hint`}
          disabled={save.pending}
          onClick={() => void save.run(!on)}
          className={cn(
            "relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none disabled:opacity-60",
            on ? "bg-primary" : "bg-foreground/20",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute top-1 left-1 size-5 rounded-full bg-white shadow-sm transition-transform",
              on && "translate-x-5",
            )}
          />
        </button>
      </div>
      <CommandAlert error={save.error} />
    </div>
  );
}
