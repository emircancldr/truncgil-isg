"use client";

import { useListCategories, useListUnits, type CategoryView } from "@isg/api-client";
import { useTranslations } from "next-intl";

import type { Column } from "@/components/data-table";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";
import { PriorityChip } from "@/features/isg/components/chips";

import { useDialog } from "../../use-dialog";
import { RecordList } from "../record-list";
import type { Placed } from "../tree";
import { useTreeColumns } from "../tree-columns";
import { CategoryForm } from "./category-form";

/** Hazard categories, each with the unit and priority suggested during triage. */
export function CategoryTree() {
  const t = useTranslations("admin.organization");
  const { state, show, close } = useDialog<{ id?: string; parentId?: string }>();
  const result = useListCategories();
  const categories = result.data?.data ?? [];
  const units = useListUnits().data?.data ?? [];

  const { name, code, add } = useTreeColumns<CategoryView>({
    onOpen: (id) => show({ id }),
    onAddUnder: (parentId) => show({ parentId }),
  });
  const defaults: Column<Placed<CategoryView>>[] = [
    {
      id: "unit",
      header: t("categories.unit"),
      className: "hidden md:table-cell",
      cell: ({ item }) =>
        units.find((unit) => unit.id === item.defaultUnitId)?.name ?? (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "priority",
      header: t("categories.priority"),
      className: "whitespace-nowrap",
      cell: ({ item }) =>
        item.defaultPriority ? (
          <PriorityChip priority={item.defaultPriority} />
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <>
      <RecordList
        label={t("tabs.categories")}
        items={categories}
        columns={[name, code, ...defaults, add]}
        newLabel={t("categories.new")}
        onNew={() => show({})}
        empty={t("categories.empty")}
        loading={result.isPending}
        failed={result.isError}
      />
      <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : close())}>
        <GlassDialogContent>
          {state ? (
            <CategoryForm
              key={state.turn}
              categories={categories}
              units={units}
              category={categories.find(({ id }) => id && id === state.content.id)}
              parentId={state.content.parentId}
              onClose={close}
            />
          ) : null}
        </GlassDialogContent>
      </GlassDialog>
    </>
  );
}
