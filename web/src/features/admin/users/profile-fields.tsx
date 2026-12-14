import { useTranslations } from "next-intl";
import { useState } from "react";

import type { CommandError } from "@/features/isg/command-error";
import { Field, input } from "@/features/isg/triage/form-parts";
import { cn } from "@/lib/utils";

const FIELDS = {
  employeeNo: { type: "text", max: 32 },
  fullName: { type: "text", max: 200 },
  email: { type: "email", max: 254 },
  phone: { type: "tel", max: 32 },
  jobTitle: { type: "text", max: 120 },
} as const;
type Name = keyof typeof FIELDS;

/** The API's own rules, checked first so the message appears next to the field. */
const VALID: Partial<Record<Name, (value: string) => boolean>> = {
  employeeNo: (value) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value),
  fullName: (value) => value !== "",
  email: (value) => value === "" || /^[^\s@]+@[^\s@]+$/.test(value),
};
const valid = (name: Name, value: string) => VALID[name]?.(value.trim()) ?? true;

/** What an administrator types about a person, when creating an account and when editing one. */
export function useProfileFields<N extends Name>(initial: Record<N, string>) {
  const [values, setValues] = useState(initial);
  const [checked, setChecked] = useState(false);
  const names = Object.keys(initial) as N[];
  return {
    names,
    values,
    checked,
    set: (name: N, value: string) => setValues((old) => ({ ...old, [name]: value })),
    /** The trimmed values with empty ones left out, or null after marking the wrong fields. */
    read: () => {
      setChecked(true);
      if (!names.every((name) => valid(name, values[name]))) return null;
      return Object.fromEntries(
        names.map((name) => [name, values[name].trim() || undefined]),
      ) as Partial<Record<N, string>>;
    },
  };
}

export function ProfileFields<N extends Name>({
  form: { names, values, checked, set },
  error,
}: {
  form: ReturnType<typeof useProfileFields<N>>;
  /** The refused command, for the fields the API did not accept. */
  error: CommandError | null;
}) {
  const t = useTranslations("admin.users");
  return names.map((name) => {
    const text: Name = name; // next-intl cannot check keys built from a generic name
    const wrong = checked && (!valid(name, values[name]) || Boolean(error?.fields?.[name]));
    return (
      <Field
        key={name}
        label={t(`fields.${text}`)}
        htmlFor={`user-${name}`}
        hint={name === "employeeNo" ? t("fields.employeeNoHint") : undefined}
        error={wrong && t.has(`invalid.${text}`) ? t(`invalid.${text}`) : null}
      >
        <input
          id={`user-${name}`}
          type={FIELDS[name].type}
          value={values[name]}
          maxLength={FIELDS[name].max}
          autoComplete="off"
          aria-invalid={wrong || undefined}
          onChange={(e) => set(name, e.target.value)}
          className={cn(input, "h-11")}
        />
      </Field>
    );
  });
}
