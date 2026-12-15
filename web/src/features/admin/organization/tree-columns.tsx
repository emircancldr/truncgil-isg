import { CornerDownRight, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import type { Column } from "@/components/data-table";
import { cn } from "@/lib/utils";

import type { Placed } from "./tree";

type Item = { id?: string; code?: string; name?: string; active?: boolean };

const focusRing = "focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none";

/** The columns every tree of records shares: the indented name, the code and "add under this". */
export function useTreeColumns<T extends Item>({
  onOpen,
  onAddUnder,
}: {
  onOpen: (id: string) => void;
  /** Left out for records without a tree, which do not use the "add" column. */
  onAddUnder?: (id: string) => void;
}): Record<"name" | "code" | "add", Column<Placed<T>>> {
  const t = useTranslations("admin.organization");
  return {
    name: {
      id: "name",
      header: t("fields.name"),
      className: "min-w-48",
      cell: ({ item: { id = "", name = "", active }, depth }) => (
        <div className="flex items-center gap-2" style={{ paddingLeft: `${depth * 1.25}rem` }}>
          {depth > 0 ? (
            <CornerDownRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
          ) : null}
          <button
            type="button"
            onClick={() => onOpen(id)}
            aria-label={t("open", { name })}
            className={cn(
              "rounded text-left font-medium hover:text-primary-text hover:underline",
              focusRing,
              !active && "text-muted-foreground",
            )}
          >
            {name}
          </button>
          {active ? null : (
            <span className="rounded-full bg-foreground/8 px-2 py-0.5 text-xs font-semibold text-muted-foreground">
              {t("inactive")}
            </span>
          )}
        </div>
      ),
    },
    code: {
      id: "code",
      header: t("fields.code"),
      className: "hidden whitespace-nowrap sm:table-cell",
      cell: ({ item }) => <span className="font-mono text-xs">{item.code}</span>,
    },
    add: {
      id: "add",
      header: <span className="sr-only">{t("actions")}</span>,
      // On a phone the form's parent field does the same.
      className: "hidden w-12 pl-0 sm:table-cell",
      cell: ({ item: { id = "", name = "", active } }) =>
        active ? (
          <button
            type="button"
            onClick={() => onAddUnder?.(id)}
            aria-label={t("addUnder", { name })}
            title={t("addUnder", { name })}
            className={cn(
              "grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-primary/10 hover:text-primary-text",
              focusRing,
            )}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        ) : null,
    },
  };
}
