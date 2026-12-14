"use client";

import { useListRoles, useListUnits } from "@isg/api-client";
import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";

import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import { STATUSES, type UserFilters } from "./user-filters";

type Props = {
  filters: UserFilters;
  onChange: (next: Partial<UserFilters>) => void;
};

/**
 * Search, status, role and unit filters of the user list. Roles and units need their own admin
 * permission; without it the API refuses the list and that filter is left out.
 */
export function UserToolbar({ filters, onChange }: Props) {
  const t = useTranslations("admin.users");
  const roles = useListRoles({ query: { staleTime: 10 * 60_000 } });
  const units = useListUnits({ query: { staleTime: 10 * 60_000 } });

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1.4fr)_repeat(3,minmax(0,1fr))]">
      <SearchBox value={filters.q} onChange={(q) => onChange({ q })} />
      <Select
        label={t("filters.status")}
        all={t("filters.allStatuses")}
        value={filters.status}
        onChange={(value) => onChange({ status: value as UserFilters["status"] })}
      >
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {t(`status.${status}`)}
          </option>
        ))}
      </Select>
      {roles.isError ? null : (
        <Select
          label={t("filters.role")}
          all={t("filters.allRoles")}
          value={filters.roleCode}
          onChange={(roleCode) => onChange({ roleCode })}
        >
          {(roles.data?.data ?? []).map((role) => (
            <option key={role.id} value={role.code}>
              {role.name}
            </option>
          ))}
        </Select>
      )}
      {units.isError ? null : (
        <Select
          label={t("filters.unit")}
          all={t("filters.allUnits")}
          value={filters.unitId}
          onChange={(unitId) => onChange({ unitId })}
        >
          {(units.data?.data ?? []).map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}

function Select({
  label,
  all,
  value,
  onChange,
  children,
}: {
  label: string;
  /** The option that clears the filter. */
  all: string;
  value?: string;
  onChange: (value: string | undefined) => void;
  children: ReactNode;
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className={cn(field, "w-full")}
      >
        <option value="">{all}</option>
        {children}
      </select>
    </label>
  );
}

function SearchBox({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string | undefined) => void;
}) {
  const t = useTranslations("admin.users");
  const [text, setText] = useState(value ?? "");

  // Search as the user types, but only once they pause.
  useEffect(() => {
    const next = text.trim() || undefined;
    if (next === value) return;
    const timer = setTimeout(() => onChange(next), 350);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <label className="relative">
      <span className="sr-only">{t("search")}</span>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("searchPlaceholder")}
        className={cn(field, "w-full pr-10 pl-10")}
      />
      {text ? (
        <button
          type="button"
          onClick={() => setText("")}
          aria-label={t("clearSearch")}
          className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </label>
  );
}
