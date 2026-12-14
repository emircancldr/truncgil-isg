"use client";

import {
  activateUser,
  deactivateUser,
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  removeUserMembership,
  resetUserPassword,
  useGetUser,
  type Membership,
} from "@isg/api-client";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { GlassButton } from "@/components/liquid-glass";
import {
  GlassDialogClose,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { describeError, ifMatch } from "@/features/isg/command-error";
import { CommandAlert } from "@/features/isg/components/command-alert";
import { useCommand } from "@/features/isg/use-command";

import { EditUserForm } from "./edit-user-form";
import type { Issued } from "./temporary-password";
import { UserFacts } from "./user-facts";

/** The changes that ask for a confirmation first. */
type Asking = { action: "reset" | "deactivate" } | { action: "removeUnit"; unit: Membership };
type Action = Asking | { action: "activate" };

/** One account with its roles and units, and the changes an administrator makes to it. */
export function UserDetails({ id, onReset }: { id: string; onReset: (issued: Issued) => void }) {
  const t = useTranslations("admin.users");
  const [asking, setAsking] = useState<Asking | null>(null);
  const [editing, setEditing] = useState(false);
  // Every read of an account is logged as access to personal data, so it is not refetched idly.
  const result = useGetUser(id, { query: { refetchOnWindowFocus: false } });
  const user = result.data?.data;

  const command = useCommand({
    send: async (change: Action) => {
      if (change.action === "reset") {
        const { data } = await resetUserPassword(id);
        return data.temporaryPassword;
      }
      if (change.action === "removeUnit") {
        await removeUserMembership(id, change.unit.unitId ?? "");
        return undefined;
      }
      const options = { headers: ifMatch(user?.version) };
      await (change.action === "activate"
        ? activateUser(id, options)
        : deactivateUser(id, options));
      return undefined;
    },
    refresh: [getSearchUsersQueryKey(), getGetUserQueryKey(id)],
    onDone: (password) => {
      setAsking(null);
      if (password) onReset({ reason: "reset", name: user?.fullName ?? "", password });
    },
  });

  if (!user) {
    return (
      <div className="flex flex-col gap-4">
        <GlassDialogTitle>{t("title")}</GlassDialogTitle>
        {result.error ? (
          <CommandAlert error={describeError(result.error)} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("details.loading")}</p>
        )}
        <GlassDialogFooter>
          <GlassDialogClose>{t("close")}</GlassDialogClose>
        </GlassDialogFooter>
      </div>
    );
  }

  if (editing) {
    return <EditUserForm user={user} onClose={() => setEditing(false)} />;
  }

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-4">
          <GlassDialogTitle>{user.fullName}</GlassDialogTitle>
          <GlassDialogDescription>
            <span className="font-mono text-xs font-semibold">{user.employeeNo}</span>{" "}
            {user.jobTitle}
          </GlassDialogDescription>
        </div>
        {asking ? null : (
          <GlassButton
            type="button"
            size="sm"
            icon={<Pencil aria-hidden />}
            onClick={() => {
              command.clearError();
              setEditing(true);
            }}
          >
            {t("edit.open")}
          </GlassButton>
        )}
      </div>
      <UserFacts
        user={user}
        onRemoveUnit={asking ? undefined : (unit) => setAsking({ action: "removeUnit", unit })}
      />
      <CommandAlert error={command.error} />
      {asking ? (
        <>
          <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm">
            {asking.action === "removeUnit"
              ? t("details.confirm.removeUnit", { unit: asking.unit.unitName ?? "" })
              : t(`details.confirm.${asking.action}`)}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <GlassButton type="button" size="md" onClick={() => setAsking(null)}>
              {t("cancel")}
            </GlassButton>
            <GlassButton
              type="button"
              size="md"
              material="tinted"
              className="bg-destructive text-white"
              disabled={command.pending}
              onClick={() => void command.run(asking)}
            >
              {command.pending ? t("sending") : t("details.confirm.yes", { action: asking.action })}
            </GlassButton>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <GlassButton type="button" size="md" onClick={() => setAsking({ action: "reset" })}>
              {t("details.reset")}
            </GlassButton>
            {user.status === "ACTIVE" ? (
              <GlassButton
                type="button"
                size="md"
                onClick={() => setAsking({ action: "deactivate" })}
              >
                {t("details.deactivate")}
              </GlassButton>
            ) : (
              <GlassButton
                type="button"
                size="md"
                disabled={command.pending}
                onClick={() => void command.run({ action: "activate" })}
              >
                {t(user.status === "LOCKED" ? "details.unlock" : "details.activate")}
              </GlassButton>
            )}
          </div>
          <GlassDialogFooter>
            <GlassDialogClose variant="solid">{t("close")}</GlassDialogClose>
          </GlassDialogFooter>
        </>
      )}
    </div>
  );
}
