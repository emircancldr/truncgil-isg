"use client";

import { useListRoles, useListUnits } from "@isg/api-client";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import { SearchBox } from "../search-box";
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
      <SearchBox
        label={t("search")}
        placeholder={t("searchPlaceholder")}
        value={filters.q}
        onChange={(q) => onChange({ q })}
      />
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
