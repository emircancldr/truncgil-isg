"use client";

import { createUser, getSearchUsersQueryKey, type CreateUser } from "@isg/api-client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { Field, input } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";
import { cn } from "@/lib/utils";

import { RolePicker } from "./role-picker";
import type { Issued } from "./temporary-password";

const EMPTY = { employeeNo: "", fullName: "", email: "", phone: "", jobTitle: "" };
type Values = typeof EMPTY;
type Name = keyof Values;

const INPUTS: { name: Name; type?: string; max: number }[] = [
  { name: "employeeNo", max: 32 },
  { name: "fullName", max: 200 },
  { name: "email", type: "email", max: 254 },
  { name: "phone", type: "tel", max: 32 },
  { name: "jobTitle", max: 120 },
];

/** The API's own rules, checked first so the message appears next to the field. */
const VALID: Partial<Record<Name, (value: string) => boolean>> = {
  employeeNo: (value) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value),
  fullName: (value) => value !== "",
  email: (value) => value === "" || /^[^\s@]+@[^\s@]+$/.test(value),
};

export function CreateUserForm({ onCreated }: { onCreated: (issued: Issued) => void }) {
  const t = useTranslations("admin.users");
  const [values, setValues] = useState<Values>(EMPTY);
  const [roles, setRoles] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const create = useCommand({
    send: (body: CreateUser) => createUser(body),
    refresh: [getSearchUsersQueryKey()],
    onDone: ({ data }) =>
      onCreated({
        reason: "created",
        name: data.user?.fullName ?? "",
        password: data.temporaryPassword ?? "",
      }),
  });

  const invalid = (name: Name) =>
    !(VALID[name]?.(values[name].trim()) ?? true) || Boolean(create.error?.fields?.[name]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (INPUTS.some(({ name }) => !(VALID[name]?.(values[name].trim()) ?? true))) return;
    const text = (name: Name) => values[name].trim() || undefined;
    void create.run({
      employeeNo: values.employeeNo.trim(),
      fullName: values.fullName.trim(),
      email: text("email"),
      phone: text("phone"),
      jobTitle: text("jobTitle"),
      roles,
    });
  };

  return (
    <form onSubmit={send} className="flex min-h-0 flex-col gap-4" noValidate>
      <GlassDialogTitle>{t("create.title")}</GlassDialogTitle>
      <GlassDialogDescription>{t("create.description")}</GlassDialogDescription>
      <div className="-mx-1 flex min-h-0 flex-col gap-3.5 overflow-y-auto px-1 py-0.5">
        {INPUTS.map(({ name, type = "text", max }) => {
          const wrong = touched && invalid(name);
          return (
            <Field
              key={name}
              label={t(`fields.${name}`)}
              htmlFor={`user-${name}`}
              hint={name === "employeeNo" ? t("fields.employeeNoHint") : undefined}
              error={wrong && t.has(`invalid.${name}`) ? t(`invalid.${name}`) : null}
            >
              <input
                id={`user-${name}`}
                type={type}
                value={values[name]}
                maxLength={max}
                autoComplete="off"
                aria-invalid={wrong || undefined}
                onChange={(e) => setValues((old) => ({ ...old, [name]: e.target.value }))}
                className={cn(input, "h-11")}
              />
            </Field>
          );
        })}
        <RolePicker
          legend={t("fields.roles")}
          hint={t("fields.rolesHint")}
          value={roles}
          onChange={setRoles}
        />
      </div>
      <CommandAlert error={create.error} />
      <GlassDialogFooter>
        <GlassDialogClose>{t("cancel")}</GlassDialogClose>
        <GlassDialogClose type="submit" variant="solid" disabled={create.pending}>
          {create.pending ? t("sending") : t("create.submit")}
        </GlassDialogClose>
      </GlassDialogFooter>
    </form>
  );
}
