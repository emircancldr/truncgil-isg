import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Field, input } from "@/features/isg/triage/form-parts";
import { cn } from "@/lib/utils";

import { asTree } from "./tree";

/** The code, typed once when the record is created; it cannot change later. */
export function CodeField(props: TextProps) {
  const t = useTranslations("admin.organization.fields");
  return (
    <TextField
      {...props}
      id="record-code"
      label={t("code")}
      hint={t("codeHint")}
      max={32}
      error={t("codeInvalid")}
    />
  );
}

export function NameField({ max = 200, ...props }: TextProps & { max?: number }) {
  const t = useTranslations("admin.organization.fields");
  return (
    <TextField {...props} id="record-name" label={t("name")} max={max} error={t("nameInvalid")} />
  );
}

type TextProps = { value: string; wrong: boolean; onChange: (value: string) => void };

export function TextField({
  id,
  label,
  hint,
  error,
  max,
  value,
  wrong = false,
  onChange,
}: Omit<TextProps, "wrong"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  max: number;
  wrong?: boolean;
}) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={wrong ? error : null}>
      <input
        id={id}
        value={value}
        maxLength={max}
        autoComplete="off"
        aria-invalid={wrong || undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(input, "h-11")}
      />
    </Field>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  none,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  /** The option for leaving it empty; without it one of the others must be chosen. */
  none?: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <select
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(input, "h-11")}
      >
        {none ? <option value="">{none}</option> : null}
        {children}
      </select>
    </Field>
  );
}

type Choice = { id?: string; parentId?: string; name?: string; active?: boolean };

/** Active records as options, indented as a tree. An inactive one shows only while it is chosen. */
export function TreeOptions({ items, chosen }: { items: readonly Choice[]; chosen?: string }) {
  const t = useTranslations("admin.organization");
  return asTree(items.filter(({ id, active }) => active || id === chosen)).map(
    ({ item, depth }) => (
      <option key={item.id} value={item.id}>
        {"   ".repeat(depth)}
        {item.active ? item.name : t("inactiveOption", { name: item.name ?? "" })}
      </option>
    ),
  );
}
