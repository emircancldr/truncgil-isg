import { useListRoles, type Membership, type UserDetail } from "@isg/api-client";
import { X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { UserStatusChip } from "./user-status-chip";

/** What the account is and may do. Without `onRemoveUnit` the unit memberships are read-only. */
export function UserFacts({
  user,
  onRemoveUnit,
}: {
  user: UserDetail;
  onRemoveUnit?: (unit: Membership) => void;
}) {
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
      {user.email ? (
        <Fact label={t("details.email")}>
          <span className="break-all">{user.email}</span>
        </Fact>
      ) : null}
      {user.phone ? <Fact label={t("details.phone")}>{user.phone}</Fact> : null}
      <Fact label={t("details.roles")}>{(user.roles ?? []).map(roleName).join(", ")}</Fact>
      <Fact label={t("details.units")}>
        {user.units?.length
          ? user.units.map((unit) => (
              <span key={unit.unitId} className="flex items-start justify-between gap-2">
                <span>
                  {unit.unitName}{" "}
                  <span className="text-muted-foreground">
                    (
                    {unit.memberRole === "MANAGER"
                      ? t("memberRoles.MANAGER")
                      : t("memberRoles.STAFF")}
                    {unit.title ? `, ${unit.title}` : null})
                  </span>
                </span>
                {onRemoveUnit ? (
                  <button
                    type="button"
                    aria-label={t("details.removeUnit", { unit: unit.unitName ?? "" })}
                    onClick={() => onRemoveUnit(unit)}
                    className="-my-0.5 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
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
