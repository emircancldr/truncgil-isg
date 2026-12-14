import {
  useListPermissions,
  useListRoles,
  type AuditLogView,
  type Membership,
} from "@isg/api-client";
import { useFormatter, useTranslations } from "next-intl";

import { wholeUnits } from "@/features/isg/duration";

import { snapshotValue } from "./changes";

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T/;

/** Turns the codes and raw values of an audit entry into words. Unknown ones are shown as is. */
export function useAuditText() {
  const t = useTranslations("admin.audit");
  const tUsers = useTranslations("admin.users");
  const tSettings = useTranslations("admin.settings");
  const tRoles = useTranslations("roles");
  const format = useFormatter();
  const roles = useListRoles({ query: { staleTime: 10 * 60_000 } });
  const permissions = useListPermissions({ query: { staleTime: 60 * 60_000 } });

  const lookUp = (group: string, code: string) =>
    t.has(`${group}.${code}`) ? t(`${group}.${code}`) : code;
  const roleName = (code: string) =>
    roles.data?.data.find((role) => role.code === code)?.name ??
    (tRoles.has(code) ? tRoles(code) : code);
  const membership = ({ unitName, unitId, memberRole, title }: Membership) => {
    const role = memberRole === "MANAGER" ? "memberRoles.MANAGER" : "memberRoles.STAFF";
    return `${unitName ?? unitId} (${[tUsers(role), title].filter(Boolean).join(", ")})`;
  };

  const value = (field: string, raw: unknown): string => {
    if (raw === undefined || raw === null || raw === "") return "—";
    if (Array.isArray(raw)) {
      if (raw.length === 0) return "—";
      if (field === "userIds") return tUsers("count", { count: raw.length });
      return raw.map((item) => value(field, item)).join(", ");
    }
    if (typeof raw === "boolean") {
      return t(`values.${field === "value" ? "switch" : "answer"}.${raw ? "yes" : "no"}`);
    }
    if (typeof raw === "object") {
      return "unitId" in raw ? membership(raw as Membership) : JSON.stringify(raw);
    }
    if (typeof raw === "number") {
      if (!field.endsWith("Minutes")) return format.number(raw);
      const { count, unit } = wholeUnits(raw);
      return `${format.number(count)} ${tSettings(`sla.units.${unit}`)}`;
    }
    const text = String(raw);
    if (field === "status") return tUsers.has(`status.${text}`) ? tUsers(`status.${text}`) : text;
    if (/roles$/i.test(field)) return roleName(text);
    if (field === "permissions") {
      return permissions.data?.data.find(({ code }) => code === text)?.description ?? text;
    }
    if (TIMESTAMP.test(text)) {
      return format.dateTime(new Date(text), { dateStyle: "medium", timeStyle: "short" });
    }
    return text;
  };

  return {
    action: (code = "") => lookUp("actions", code),
    entityType: (code = "") => lookUp("entities", code),
    field: (name: string) => lookUp("fields", name),
    actor: ({ actorId, actorName }: AuditLogView) => actorName ?? (actorId ? "—" : t("system")),
    value,
    /** Which record the entry is about, by its name or number. */
    subject: (entry: AuditLogView): string | undefined => {
      if (entry.entityType === "SYSTEM_SETTING") return lookUp("settings", entry.entityId ?? "");
      const users = snapshotValue(entry, "userIds");
      if (Array.isArray(users)) return tUsers("count", { count: users.length });
      const name =
        entry.entityName ?? snapshotValue(entry, "name") ?? snapshotValue(entry, "fileName");
      return typeof name === "string" ? name : undefined;
    },
  };
}

export type AuditText = ReturnType<typeof useAuditText>;
