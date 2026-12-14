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
import { useCommand } from "@/features/isg/use-command";

import { ProfileFields, useProfileFields } from "./profile-fields";
import { RolePicker } from "./role-picker";
import type { Issued } from "./temporary-password";

const EMPTY = { employeeNo: "", fullName: "", email: "", phone: "", jobTitle: "" };

export function CreateUserForm({ onCreated }: { onCreated: (issued: Issued) => void }) {
  const t = useTranslations("admin.users");
  const form = useProfileFields(EMPTY);
  const [roles, setRoles] = useState<string[]>([]);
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

  const send = (event: FormEvent) => {
    event.preventDefault();
    const profile = form.read();
    if (!profile) return;
    const { employeeNo = "", fullName = "" } = profile;
    void create.run({ ...profile, employeeNo, fullName, roles });
  };

  return (
    <form onSubmit={send} className="flex min-h-0 flex-col gap-4" noValidate>
      <GlassDialogTitle>{t("create.title")}</GlassDialogTitle>
      <GlassDialogDescription>{t("create.description")}</GlassDialogDescription>
      <div className="-mx-1 flex min-h-0 flex-col gap-3.5 overflow-y-auto px-1 py-0.5">
        <ProfileFields form={form} error={create.error} />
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
