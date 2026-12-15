"use client";

import { useListPermissions, useListRoles, type RoleView } from "@isg/api-client";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { DataTable, type Column } from "@/components/data-table";
import { GlassButton } from "@/components/liquid-glass";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";

import { useDialog } from "../use-dialog";
import { RoleForm } from "./role-form";
import { SystemRole } from "./system-role";

/** An id opens that role; otherwise a new one starts with the permissions of `like`. */
type Content = { id?: string; like?: readonly string[] };

/** The built-in roles to look at and the customer's own ones to manage. */
export function Roles() {
  const t = useTranslations("admin.roles");
  const tFields = useTranslations("admin.organization.fields");
  const { state, show, close } = useDialog<Content>();
  const result = useListRoles();
  const permissions = useListPermissions({ query: { staleTime: 60 * 60_000 } });
  const all = permissions.data?.data ?? [];
  // The customer's own roles first: they are the ones to work on.
  const roles = [...(result.data?.data ?? [])].sort(
    (a, b) =>
      Number(a.system) - Number(b.system) || (a.name ?? "").localeCompare(b.name ?? "", "tr"),
  );
  const role = roles.find(({ id }) => id && id === state?.content.id);

  const columns: Column<RoleView>[] = [
    {
      id: "name",
      header: tFields("name"),
      className: "min-w-40",
      cell: ({ id, name = "" }) => (
        <button
          type="button"
          aria-label={t("open", { name })}
          onClick={() => show({ id })}
          className="rounded text-left font-medium hover:text-primary-text hover:underline focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          {name}
        </button>
      ),
    },
    {
      id: "code",
      header: t("code"),
      className: "hidden sm:table-cell",
      cell: ({ code }) => <span className="font-mono text-xs">{code}</span>,
    },
    {
      id: "kind",
      header: t("columns.kind"),
      cell: ({ system }) =>
        system ? (
          <span className="text-muted-foreground">{t("builtIn")}</span>
        ) : (
          <span className="font-medium text-primary-text">{t("custom")}</span>
        ),
    },
    {
      id: "permissions",
      header: t("columns.permissions"),
      className: "tabular-nums",
      cell: ({ permissions: codes }) => codes?.length ?? 0,
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
      <header className="flex animate-rise-in flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <GlassButton
          type="button"
          size="md"
          material="tinted"
          className="bg-primary text-primary-foreground"
          icon={<Plus aria-hidden />}
          disabled={!permissions.isSuccess}
          onClick={() => show({})}
        >
          {t("new")}
        </GlassButton>
      </header>
      {result.isError || permissions.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {t(result.isError ? "loadError" : "permissionsError")}
        </p>
      ) : null}
      {result.isError ? null : (
        <DataTable
          label={t("title")}
          columns={columns}
          rows={roles}
          rowKey={({ id }) => id ?? ""}
          loading={result.isPending}
          empty={t("empty")}
        />
      )}
      <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : close())}>
        <GlassDialogContent>
          {role?.system ? (
            <SystemRole
              role={role}
              permissions={all}
              onCopy={() => show({ like: role.permissions })}
              onClose={close}
            />
          ) : state ? (
            <RoleForm
              key={state.turn}
              permissions={all}
              role={role}
              like={state.content.like}
              onClose={close}
            />
          ) : null}
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
}
