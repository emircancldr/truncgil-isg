"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { field } from "@/features/isg/queue/queue-toolbar";
import { cn } from "@/lib/utils";

import {
  ACTIONS,
  ALL_ACTIONS,
  ENTITY_TYPES,
  type AuditFilters,
  type EntityType,
} from "./audit-filters";
import type { AuditText } from "./use-audit-text";

/** What, on which kind of record and when; a person or record picked from an entry shows as a chip. */
export function AuditToolbar({
  filters,
  onChange,
  text,
  actor,
  record,
}: {
  filters: AuditFilters;
  onChange: (next: Partial<AuditFilters>) => void;
  text: AuditText;
  /** Names of the picked person and record, once an entry has told them. */
  actor?: string;
  record?: string;
}) {
  const t = useTranslations("admin.audit");
  const { entityType, action } = filters;
  const actions = entityType ? ACTIONS[entityType] : ALL_ACTIONS;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Labelled label={t("filters.entityType")}>
          <select
            value={entityType ?? ""}
            onChange={(e) =>
              // Another kind of record has other actions, and the picked record is not one of them.
              onChange({
                entityType: (e.target.value || undefined) as EntityType | undefined,
                entityId: undefined,
                action: undefined,
              })
            }
            className={cn(field, "w-full")}
          >
            <option value="">{t("filters.allTypes")}</option>
            {ENTITY_TYPES.map((type) => (
              <option key={type} value={type}>
                {text.entityType(type)}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled label={t("filters.action")}>
          <select
            value={action ?? ""}
            onChange={(e) => onChange({ action: e.target.value || undefined })}
            className={cn(field, "w-full")}
          >
            <option value="">{t("filters.allActions")}</option>
            {actions.map((code) => (
              <option key={code} value={code}>
                {text.action(code)}
              </option>
            ))}
          </select>
        </Labelled>
        <Labelled label={t("filters.from")}>
          <input
            type="date"
            value={filters.from ?? ""}
            max={filters.to}
            onChange={(e) => onChange({ from: e.target.value || undefined })}
            className={cn(field, "w-full")}
          />
        </Labelled>
        <Labelled label={t("filters.to")}>
          <input
            type="date"
            value={filters.to ?? ""}
            min={filters.from}
            onChange={(e) => onChange({ to: e.target.value || undefined })}
            className={cn(field, "w-full")}
          />
        </Labelled>
      </div>
      {filters.actorId || filters.entityId ? (
        <div className="flex flex-wrap gap-2">
          {filters.actorId ? (
            <Chip
              label={t("filters.onlyActor", { name: actor ?? t("filters.picked") })}
              remove={t("filters.clearActor")}
              onRemove={() => onChange({ actorId: undefined })}
            />
          ) : null}
          {filters.entityId ? (
            <Chip
              label={t("filters.onlyRecord", { name: record ?? t("filters.picked") })}
              remove={t("filters.clearRecord")}
              onRemove={() => onChange({ entityId: undefined })}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="px-1 text-xs text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Chip({
  label,
  remove,
  onRemove,
}: {
  label: string;
  remove: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent py-1 pr-1 pl-3.5 text-sm font-medium text-accent-foreground">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={remove}
        title={remove}
        className="grid size-7 place-items-center rounded-full hover:bg-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <X className="size-4" aria-hidden />
      </button>
    </span>
  );
}
