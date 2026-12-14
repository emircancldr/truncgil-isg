"use client";

import {
  activateUser,
  deactivateUser,
  getGetUserQueryKey,
  getSearchUsersQueryKey,
  resetUserPassword,
  useGetUser,
  useListRoles,
  type UserDetail,
} from "@isg/api-client";
import { useFormatter, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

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

import type { Issued } from "./temporary-password";
import { UserStatusChip } from "./user-status-chip";

type Action = "reset" | "deactivate" | "activate";

/** One account with its roles and units, and the changes an administrator makes to it. */
export function UserDetails({ id, onReset }: { id: string; onReset: (issued: Issued) => void }) {
  const t = useTranslations("admin.users");
  const [asking, setAsking] = useState<"reset" | "deactivate" | null>(null);
  // Every read of an account is logged as access to personal data, so it is not refetched idly.
  const result = useGetUser(id, { query: { refetchOnWindowFocus: false } });
  const user = result.data?.data;

  const command = useCommand({
    send: async (action: Action) => {
      if (action === "reset") {
        const { data } = await resetUserPassword(id);
        return data.temporaryPassword;
      }
      const options = { headers: ifMatch(user?.version) };
      await (action === "activate" ? activateUser(id, options) : deactivateUser(id, options));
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

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <GlassDialogTitle>{user.fullName}</GlassDialogTitle>
      <GlassDialogDescription>
        <span className="font-mono text-xs font-semibold">{user.employeeNo}</span> {user.jobTitle}
      </GlassDialogDescription>
      <Facts user={user} />
      <CommandAlert error={command.error} />
      {asking ? (
        <>
          <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm">
            {t(`details.confirm.${asking}`)}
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
              {command.pending ? t("sending") : t("details.confirm.yes", { action: asking })}
            </GlassButton>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <GlassButton type="button" size="md" onClick={() => setAsking("reset")}>
              {t("details.reset")}
            </GlassButton>
            {user.status === "ACTIVE" ? (
              <GlassButton type="button" size="md" onClick={() => setAsking("deactivate")}>
                {t("details.deactivate")}
              </GlassButton>
            ) : (
              <GlassButton
                type="button"
                size="md"
                disabled={command.pending}
                onClick={() => void command.run("activate")}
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

function Facts({ user }: { user: UserDetail }) {
  const t = useTranslations("admin.users");
  const builtIn = useTranslations("roles");
  const format = useFormatter();
  const roles = useListRoles({ query: { staleTime: 10 * 60_000 } });
  const roleName = (code: string) =>
    roles.data?.data.find((role) => role.code === code)?.name ??
    (builtIn.has(code) ? builtIn(code) : code);

  return (
    <dl className="-mx-1 grid min-h-0 gap-3 overflow-y-auto px-1 text-sm sm:grid-cols-2">
      <Fact label={t("columns.status")}>
        <UserStatusChip status={user.status} />
        {user.status === "LOCKED" && user.lockedUntil ? (
          <span className="mt-1 block text-xs text-muted-foreground">
            {t("details.lockedUntil", {
              time: format.dateTime(new Date(user.lockedUntil), { timeStyle: "short" }),
            })}
          </span>
        ) : null}
      </Fact>
      <Fact label={t("columns.lastLoginAt")}>
        {user.lastLoginAt
          ? format.dateTime(new Date(user.lastLoginAt), { dateStyle: "medium", timeStyle: "short" })
          : t("neverLoggedIn")}
      </Fact>
      {user.phone ? <Fact label={t("details.phone")}>{user.phone}</Fact> : null}
      <Fact label={t("details.roles")}>{(user.roles ?? []).map(roleName).join(", ")}</Fact>
      <Fact label={t("details.units")}>
        {user.units?.length
          ? user.units.map((unit) => (
              <span key={unit.unitId} className="block">
                {unit.unitName}{" "}
                <span className="text-muted-foreground">
                  (
                  {unit.memberRole === "MANAGER"
                    ? t("memberRoles.MANAGER")
                    : t("memberRoles.STAFF")}
                  {unit.title ? `, ${unit.title}` : null})
                </span>
              </span>
            ))
          : t("details.noUnits")}
      </Fact>
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="mb-0.5 text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
