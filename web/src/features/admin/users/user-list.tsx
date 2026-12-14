"use client";

import { useSearchUsers, type UserSummary } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

import { DataTable, type Column } from "@/components/data-table";
import { Pager } from "@/components/pager";

import {
  isUserSort,
  readFilters,
  toSearchParams,
  writeFilters,
  type UserFilters,
} from "./user-filters";
import { UserStatusChip } from "./user-status-chip";
import { UserToolbar } from "./user-toolbar";

/** Every user account, searched, filtered and sorted on the server. */
export function UserList() {
  const t = useTranslations("admin.users");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams)), [searchParams]);
  const columns = useColumns();

  const update = useCallback(
    (next: Partial<UserFilters>) => {
      // Any change other than the page starts again on the first page.
      const query = writeFilters({ ...filters, page: 0, ...next });
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  const result = useSearchUsers(toSearchParams(filters), {
    query: { placeholderData: keepPreviousData },
  });
  const page = result.data?.data;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {page ? t("count", { count: page.totalElements ?? 0 }) : " "}
        </p>
      </header>

      <UserToolbar filters={filters} onChange={update} />

      {result.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : (
        <DataTable
          label={t("title")}
          columns={columns}
          rows={page?.content ?? []}
          rowKey={(user) => user.id ?? ""}
          sort={{ id: filters.sort, desc: filters.desc }}
          onSort={({ id, desc }) => isUserSort(id) && update({ sort: id, desc })}
          loading={result.isPending}
          stale={result.isPlaceholderData}
          empty={t("empty")}
        />
      )}

      <Pager
        page={filters.page}
        pages={page?.totalPages ?? 0}
        onChange={(next) => update({ page: next })}
      />
    </div>
  );
}

function useColumns(): Column<UserSummary>[] {
  const t = useTranslations("admin.users");
  const format = useFormatter();
  return useMemo(
    () => [
      {
        id: "fullName",
        header: t("columns.fullName"),
        sortable: true,
        className: "min-w-52",
        cell: (user) => (
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{user.fullName}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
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
    ],
    [t, format],
  );
}
