"use client";

import { type Membership, useGetMe, useListCatalogUnits } from "@isg/api-client";
import { Building2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

import { field } from "@/features/isg/queue/queue-toolbar";

export type ScopeUnit = { id: string; name: string };

/** The units a member manages, by name; analytics of a unit manager covers only these. */
export function managedUnits(memberships: readonly Membership[] | undefined): ScopeUnit[] {
  return (memberships ?? [])
    .filter((m) => m.memberRole === "MANAGER" && m.unitId)
    .map((m) => ({ id: m.unitId!, name: m.unitName ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

/**
 * Whose work the analytics screens show (implementation plan, section 4.3). OHS specialists and
 * executives see every unit and may pick one from the catalogue; unit managers see their own
 * units, and the API keeps them there whatever is asked.
 */
export function useUnitScope() {
  const me = useGetMe({ query: { staleTime: 5 * 60_000 } });
  const profile = me.data?.data;
  const permissions = profile?.permissions ?? [];
  const seesAll = permissions.includes("analytics.read.all");
  const canRead = seesAll || permissions.includes("analytics.read.unit");
  const catalog = useListCatalogUnits({ query: { enabled: seesAll, staleTime: 10 * 60_000 } });
  const units = useMemo<ScopeUnit[]>(
    () =>
      seesAll
        ? (catalog.data?.data ?? []).map((u) => ({ id: u.id ?? "", name: u.name ?? "" }))
        : managedUnits(profile?.units),
    [seesAll, catalog.data, profile?.units],
  );
  return { known: profile !== undefined, seesAll, canRead, units };
}

export type UnitScope = ReturnType<typeof useUnitScope>;

/** Whether a breakdown by unit says anything: not for a manager of a single unit. */
export function comparesUnits(scope: UnitScope): boolean {
  return scope.seesAll || scope.units.length > 1;
}

/**
 * The unit filter. A choice where there is one to make; a manager of a single unit sees which
 * unit the figures are about instead.
 */
export function UnitFilter({
  scope,
  value,
  onChange,
}: {
  scope: UnitScope;
  value: string;
  onChange: (unitId: string) => void;
}) {
  const t = useTranslations("analytics.unitScope");
  if (!scope.known) {
    return null;
  }
  if (comparesUnits(scope)) {
    return (
      <label>
        <span className="sr-only">{t("label")}</span>
        <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>
          <option value="">{scope.seesAll ? t("all") : t("mine")}</option>
          {scope.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <p className="inline-flex h-11 items-center gap-2 rounded-2xl border border-border/70 bg-card/70 px-3.5 text-sm font-medium backdrop-blur">
      <Building2 className="size-4 text-muted-foreground" aria-hidden />
      {scope.units[0] ? t("only", { name: scope.units[0].name }) : t("none")}
    </p>
  );
}
