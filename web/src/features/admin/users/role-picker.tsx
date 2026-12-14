"use client";

import { useListRoles } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

/** Roles an administrator grants directly: EMPLOYEE is everyone's, the unit roles come with a unit. */
const COME_BY_THEMSELVES = new Set(["EMPLOYEE", "UNIT_STAFF", "UNIT_MANAGER"]);

export function RolePicker({
  legend,
  hint,
  value,
  onChange,
  disabledCodes = [],
}: {
  legend: string;
  hint?: string;
  value: readonly string[];
  onChange: (codes: string[]) => void;
  disabledCodes?: readonly string[];
}) {
  const t = useTranslations("admin.users.fields");
  const roles = useListRoles({ query: { staleTime: 10 * 60_000 } });

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      {roles.isError ? <p className="text-xs text-muted-foreground">{t("rolesError")}</p> : null}
      <div className="flex flex-wrap gap-2">
        {(roles.data?.data ?? []).map(({ code = "", name }) => {
          if (COME_BY_THEMSELVES.has(code)) return null;
          const picked = value.includes(code);
          const disabled = disabledCodes.includes(code);
          return (
            <label
              key={code}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-full border border-border/60 px-3 py-1.5 text-sm transition-colors",
                picked && "border-primary/50 bg-primary/8",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="checkbox"
                checked={picked}
                disabled={disabled}
                onChange={() =>
                  onChange(picked ? value.filter((c) => c !== code) : [...value, code])
                }
                className="size-4 accent-primary"
              />
              {name}
            </label>
          );
        })}
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </fieldset>
  );
}
