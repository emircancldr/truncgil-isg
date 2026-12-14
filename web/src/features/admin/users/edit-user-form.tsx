"use client";

import {
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  updateUser,
  type UpdateUser,
  type UserDetail,
} from "@isg/api-client";
import { useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { GlassButton } from "@/components/liquid-glass";
import { GlassDialogDescription, GlassDialogTitle } from "@/components/liquid-glass/glass-dialog";
import { ifMatch } from "@/features/isg/command-error";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { SubmitButton } from "@/features/isg/triage/form-parts";
import { useCommand } from "@/features/isg/use-command";

import { ProfileFields, useProfileFields } from "./profile-fields";

/** Changes a person's own details. The employee number is the login name and stays as it is. */
export function EditUserForm({ user, onClose }: { user: UserDetail; onClose: () => void }) {
  const t = useTranslations("admin.users");
  const id = user.id ?? "";
  const form = useProfileFields({
    fullName: user.fullName ?? "",
    email: user.email ?? "",
    phone: user.phone ?? "",
    jobTitle: user.jobTitle ?? "",
  });
  const save = useCommand({
    send: (body: UpdateUser) => updateUser(id, body, { headers: ifMatch(user.version) }),
    refresh: [getSearchUsersQueryKey(), getGetUserQueryKey(id)],
    onDone: onClose,
  });

  const send = (event: FormEvent) => {
    event.preventDefault();
    const profile = form.read();
    if (profile) void save.run({ ...profile, fullName: profile.fullName ?? "" });
  };

  return (
    <form onSubmit={send} className="flex min-h-0 flex-col gap-4" noValidate>
      <GlassDialogTitle>{t("edit.title")}</GlassDialogTitle>
      <GlassDialogDescription>
        <span className="font-mono text-xs font-semibold">{user.employeeNo}</span>
      </GlassDialogDescription>
      <div className="-mx-1 flex min-h-0 flex-col gap-3.5 overflow-y-auto px-1 py-0.5">
        <ProfileFields form={form} error={save.error} />
      </div>
      <CommandAlert error={save.error} />
      <div className="grid grid-cols-2 gap-2.5">
        <GlassButton type="button" size="md" onClick={onClose}>
          {t("cancel")}
        </GlassButton>
        <SubmitButton pending={save.pending}>
          {save.pending ? t("sending") : t("edit.submit")}
        </SubmitButton>
      </div>
    </form>
  );
}
