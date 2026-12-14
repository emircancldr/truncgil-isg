"use client";

import { useSearchUsers } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { FileUp, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { DataTable } from "@/components/data-table";
import { GlassButton } from "@/components/liquid-glass";
import { Pager } from "@/components/pager";

import { SelectionBar } from "./selection-bar";
import { useSelection } from "./use-selection";
import { useUserColumns } from "./user-columns";
import { UserDialog, useUserDialog } from "./user-dialog";
import {
  isUserSort,
  readFilters,
  toSearchParams,
  writeFilters,
  type UserFilters,
} from "./user-filters";
import { UserToolbar } from "./user-toolbar";

/** Every user account, searched, filtered and sorted on the server. */
export function UserList() {
  const t = useTranslations("admin.users");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => readFilters(new URLSearchParams(searchParams)), [searchParams]);
  const selection = useSelection();
  const { clear } = selection;
  const dialog = useUserDialog();
  const [affected, setAffected] = useState<number | null>(null);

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
  const rows = page?.content ?? [];
  const total = page?.totalElements ?? 0;

  const columns = useUserColumns({
    visible: rows.flatMap((user) => user.id ?? []),
    selection,
    onOpen: (id) => dialog.show({ kind: "details", id }),
  });

  const picked = selection.selection;
  const count = picked.kind === "filter" ? total : picked.ids.size;
  const assign = () => {
    const { q, status, roleCode, unitId } = filters;
    setAffected(null);
    dialog.show({
      kind: "assign",
      target:
        picked.kind === "filter"
          ? { count, filter: { q, status, roleCode, unitId } }
          : { count, userIds: [...picked.ids] },
    });
  };
  // A selection made under one filter must not silently apply to what another one shows.
  const changeFilters = useCallback(
    (next: Partial<UserFilters>) => {
      clear();
      update(next);
    },
    [clear, update],
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex animate-rise-in flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {page ? t("count", { count: total }) : " "}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <GlassButton asChild size="md">
            <Link href="/yonetim/kullanicilar/ice-aktar">
              <FileUp aria-hidden />
              {t("import")}
            </Link>
          </GlassButton>
          <GlassButton
            type="button"
            size="md"
            material="tinted"
            className="bg-primary text-primary-foreground"
            icon={<UserPlus aria-hidden />}
            onClick={() => dialog.show({ kind: "create" })}
          >
            {t("new")}
          </GlassButton>
        </div>
      </header>

      <UserToolbar filters={filters} onChange={changeFilters} />

      {count > 0 ? (
        <SelectionBar
          count={count}
          total={total}
          onSelectAll={selection.selectAll}
          onClear={clear}
          onAssign={assign}
        />
      ) : affected !== null ? (
        <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          {t("assign.done", { count: affected })}
        </p>
      ) : null}

      {result.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : (
        <DataTable
          label={t("title")}
          columns={columns}
          rows={rows}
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

      <UserDialog
        dialog={dialog}
        onAssigned={(changed) => {
          clear();
          setAffected(changed);
        }}
      />
    </div>
  );
}
