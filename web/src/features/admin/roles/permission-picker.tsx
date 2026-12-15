"use client";

import type { PermissionView } from "@isg/api-client";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { grouped } from "./role-terms";

/** The permissions by subject, to tick; without `onChange` only the given ones, to read. */
export function PermissionPicker({
  permissions,
  value,
  error,
  onChange,
}: {
  permissions: readonly PermissionView[];
  value: readonly string[];
  error?: string | null;
  onChange?: (codes: string[]) => void;
}) {
  const t = useTranslations("admin.roles");
  const shown = onChange
    ? permissions
    : permissions.filter(({ code = "" }) => value.includes(code));
  const toggle = (code: string) =>
    onChange?.(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
      {grouped(shown).map(({ group, permissions: inGroup }) => (
        <fieldset key={group} className="min-w-0">
          <legend className="mb-1 text-sm font-medium">{t(`groups.${group}`)}</legend>
          {inGroup.map(({ code = "", description }) =>
            onChange ? (
              <label
                key={code}
                className="-mx-1.5 flex cursor-pointer items-start gap-2.5 rounded-xl px-1.5 py-1.5 text-sm hover:bg-primary/5"
              >
                <input
                  type="checkbox"
                  checked={value.includes(code)}
                  onChange={() => toggle(code)}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                {description}
              </label>
            ) : (
              <p key={code} className="flex items-start gap-2.5 py-1.5 text-sm">
                <Check className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden />
                {description}
              </p>
            ),
          )}
        </fieldset>
      ))}
    </div>
  );
}
