"use client";

import {
  bulkAssignUsers,
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  useListUnits,
  type BulkAssignCommand,
} from "@isg/api-client";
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

/** Who the change applies to: picked users, or everyone a filter matches. */
export type Target = Pick<BulkAssignCommand, "userIds" | "filter"> & { count: number };
type MemberRole = "MANAGER" | "STAFF";

const control = cn(input, "h-11");

/** Grants or revokes roles and adds a unit for many users in one step. */
export function BulkAssignForm({
  target: { count, ...who },
  onDone,
}: {
  target: Target;
  onDone: (affected: number) => void;
}) {
  const t = useTranslations("admin.users");
  const units = useListUnits({ query: { staleTime: 10 * 60_000 } });
  const [addRoles, setAddRoles] = useState<string[]>([]);
  const [removeRoles, setRemoveRoles] = useState<string[]>([]);
  const [unitId, setUnitId] = useState("");
  const [memberRole, setMemberRole] = useState<MemberRole>("STAFF");
  const [title, setTitle] = useState("");
  const [touched, setTouched] = useState(false);
  const nothing = addRoles.length === 0 && removeRoles.length === 0 && !unitId;

  const assign = useCommand({
    send: (body: BulkAssignCommand) => bulkAssignUsers(body),
    refresh: [
      getSearchUsersQueryKey(),
      ...(who.userIds ?? []).map((userId) => getGetUserQueryKey(userId)),
    ],
    onDone: ({ data }) => onDone(data.affectedUsers ?? 0),
  });

  const send = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (nothing) return;
    void assign.run({
      ...who,
      addRoles,
      removeRoles,
      unit: unitId ? { unitId, memberRole, title: title.trim() || undefined } : undefined,
    });
  };

  return (
    <form onSubmit={send} className="flex min-h-0 flex-col gap-4">
      <GlassDialogTitle>{t("assign.title")}</GlassDialogTitle>
      <GlassDialogDescription>{t("assign.description", { count })}</GlassDialogDescription>
      <div className="-mx-1 flex min-h-0 flex-col gap-4 overflow-y-auto px-1 py-0.5">
        <RolePicker
          legend={t("assign.add")}
          value={addRoles}
          onChange={setAddRoles}
          disabledCodes={removeRoles}
        />
        <RolePicker
          legend={t("assign.remove")}
          value={removeRoles}
          onChange={setRemoveRoles}
          disabledCodes={addRoles}
        />
        <Field label={t("assign.unit")} htmlFor="assign-unit">
          <select
            id="assign-unit"
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className={control}
          >
            <option value="">{t("assign.noUnit")}</option>
            {(units.data?.data ?? [])
              .filter((unit) => unit.active)
              .map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}
                </option>
              ))}
          </select>
        </Field>
        {unitId ? (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label={t("assign.memberRole")} htmlFor="assign-member-role">
              <select
                id="assign-member-role"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as MemberRole)}
                className={control}
              >
                <option value="STAFF">{t("memberRoles.STAFF")}</option>
                <option value="MANAGER">{t("memberRoles.MANAGER")}</option>
              </select>
            </Field>
            <Field label={t("assign.memberTitle")} htmlFor="assign-title">
              <input
                id="assign-title"
                value={title}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
                className={control}
              />
            </Field>
          </div>
        ) : null}
      </div>
      {touched && nothing ? (
        <p role="alert" className="text-sm text-destructive">
          {t("assign.nothing")}
        </p>
      ) : null}
      <CommandAlert error={assign.error} />
      <GlassDialogFooter>
        <GlassDialogClose>{t("cancel")}</GlassDialogClose>
        <GlassDialogClose type="submit" variant="solid" disabled={assign.pending}>
          {assign.pending ? t("sending") : t("assign.submit")}
        </GlassDialogClose>
      </GlassDialogFooter>
    </form>
  );
}
