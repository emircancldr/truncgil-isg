import type { UserSummary } from "@isg/api-client";
import { KeyRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import type { Column } from "@/components/data-table";

import type { SelectionState } from "./use-selection";
import { UserStatusChip } from "./user-status-chip";

const box = "size-4 accent-primary align-middle";

export function useUserColumns({
  visible,
  selection,
  onOpen,
}: {
  /** Ids of the users on this page. */
  visible: readonly string[];
  selection: SelectionState;
  onOpen: (id: string) => void;
}): Column<UserSummary>[] {
  const t = useTranslations("admin.users");
  const format = useFormatter();
  const allPicked = visible.length > 0 && visible.every(selection.has);

  return [
    {
      id: "select",
      header: (
        <input
          type="checkbox"
          className={box}
          aria-label={t("select.page")}
          checked={allPicked}
          onChange={() => selection.set(visible, !allPicked, visible)}
        />
      ),
      className: "w-10 pr-0",
      cell: ({ id = "", fullName = "" }) => (
        <input
          type="checkbox"
          className={box}
          aria-label={t("select.one", { name: fullName })}
          checked={selection.has(id)}
          onChange={() => selection.set([id], !selection.has(id), visible)}
        />
      ),
    },
    {
      id: "fullName",
      header: t("columns.fullName"),
      sortable: true,
      className: "min-w-48",
      cell: ({ id = "", fullName = "", email }) => (
        <div className="flex min-w-0 flex-col items-start">
          <button
            type="button"
            aria-label={t("open", { name: fullName })}
            onClick={() => onOpen(id)}
            className="rounded text-left font-medium hover:text-primary-text hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            {fullName}
          </button>
          <span className="truncate text-xs text-muted-foreground">{email}</span>
        </div>
      ),
    },
    {
      id: "employeeNo",
      header: t("columns.employeeNo"),
      sortable: true,
      className: "hidden whitespace-nowrap sm:table-cell",
      cell: (user) => <span className="font-mono text-xs">{user.employeeNo}</span>,
    },
    {
      id: "jobTitle",
      header: t("columns.jobTitle"),
      className: "hidden lg:table-cell",
      cell: (user) => user.jobTitle ?? <span className="text-muted-foreground">—</span>,
    },
    {
      id: "status",
      header: t("columns.status"),
      sortable: true,
      className: "whitespace-nowrap",
      cell: (user) => (
        <span className="inline-flex items-center gap-2">
          <UserStatusChip status={user.status} />
          {user.mustChangePassword ? (
            <KeyRound
              className="size-4 text-muted-foreground"
              role="img"
              aria-label={t("mustChangePassword")}
            />
          ) : null}
        </span>
      ),
    },
    {
      id: "lastLoginAt",
      header: t("columns.lastLoginAt"),
      sortable: true,
      className: "hidden whitespace-nowrap md:table-cell",
      cell: (user) =>
        user.lastLoginAt ? (
          format.dateTime(new Date(user.lastLoginAt), { dateStyle: "medium", timeStyle: "short" })
        ) : (
          <span className="text-muted-foreground">{t("neverLoggedIn")}</span>
        ),
    },
  ];
}
