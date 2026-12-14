"use client";

import { useListUnits, type UnitView } from "@isg/api-client";
import { useTranslations } from "next-intl";

import type { Column } from "@/components/data-table";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";

import { useDialog } from "../../use-dialog";
import { RecordList } from "../record-list";
import type { Placed } from "../tree";
import { useTreeColumns } from "../tree-columns";
import { UnitForm } from "./unit-form";

/** The organization chart: the units that receive work orders, with their sub units. */
export function UnitTree() {
  const t = useTranslations("admin.organization");
  const { state, show, close } = useDialog<{ id?: string; parentId?: string }>();
  const result = useListUnits();
  const units = result.data?.data ?? [];

  const { name, code, add } = useTreeColumns<UnitView>({
    onOpen: (id) => show({ id }),
    onAddUnder: (parentId) => show({ parentId }),
  });
  const type: Column<Placed<UnitView>> = {
    id: "type",
    header: t("units.type"),
    className: "hidden whitespace-nowrap md:table-cell",
    cell: ({ item }) => (item.type ? t(`units.types.${item.type}`) : null),
  };

  return (
    <>
      <RecordList
        label={t("tabs.units")}
        items={units}
        columns={[name, code, type, add]}
        newLabel={t("units.new")}
        onNew={() => show({})}
        empty={t("units.empty")}
        loading={result.isPending}
        failed={result.isError}
      />
      <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : close())}>
        <GlassDialogContent>
          {state ? (
            <UnitForm
              key={state.turn}
              units={units}
              unit={units.find((unit) => unit.id && unit.id === state.content.id)}
              parentId={state.content.parentId}
              onClose={close}
            />
          ) : null}
        </GlassDialogContent>
      </GlassDialog>
    </>
  );
}
