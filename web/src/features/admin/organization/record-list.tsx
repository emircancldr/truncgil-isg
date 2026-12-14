"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { DataTable, type Column } from "@/components/data-table";
import { GlassButton } from "@/components/liquid-glass";

import { asTree, type Placed } from "./tree";

type Item = { id?: string; parentId?: string; name?: string; active?: boolean };

/** A whole tree of records. Inactive ones stay out of the way until they are asked for. */
export function RecordList<T extends Item>({
  label,
  items,
  columns,
  newLabel,
  onNew,
  empty,
  loading,
  failed,
}: {
  label: string;
  items: readonly T[];
  columns: readonly Column<Placed<T>>[];
  newLabel: string;
  onNew: () => void;
  empty: string;
  loading: boolean;
  failed: boolean;
}) {
  const t = useTranslations("admin.organization");
  const [all, setAll] = useState(false);
  const active = items.filter((item) => item.active);
  const inactive = items.length - active.length;

  return (
    <section aria-label={label} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>{loading || failed ? " " : t("count", { count: active.length })}</span>
          {inactive > 0 ? (
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={all}
                onChange={() => setAll(!all)}
                className="size-4 accent-primary"
              />
              {t("showInactive", { count: inactive })}
            </label>
          ) : null}
        </div>
        <GlassButton
          type="button"
          size="md"
          material="tinted"
          className="bg-primary text-primary-foreground"
          icon={<Plus aria-hidden />}
          onClick={onNew}
        >
          {newLabel}
        </GlassButton>
      </div>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : (
        <DataTable
          label={label}
          columns={columns}
          rows={asTree(all ? items : active)}
          rowKey={({ item }) => item.id ?? ""}
          loading={loading}
          empty={empty}
        />
      )}
    </section>
  );
}
