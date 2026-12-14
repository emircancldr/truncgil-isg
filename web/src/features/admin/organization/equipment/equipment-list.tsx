"use client";

import { useSearchEquipment, type EquipmentView } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import { DataTable, type Column } from "@/components/data-table";
import { GlassButton } from "@/components/liquid-glass";
import { GlassDialog, GlassDialogContent } from "@/components/liquid-glass/glass-dialog";
import { Pager } from "@/components/pager";

import { SearchBox } from "../../search-box";
import { useDialog } from "../../use-dialog";
import type { Placed } from "../tree";
import { useTreeColumns } from "../tree-columns";
import { EquipmentForm } from "./equipment-form";
import { useLocations } from "./use-locations";

const PAGE_SIZE = 20;

/** Machines and fixtures that a report can point at, searched and paged on the server. */
export function EquipmentList() {
  const t = useTranslations("admin.organization");
  const { state, show, close } = useDialog<{ equipment?: EquipmentView }>();
  const [{ q, page }, setQuery] = useState<{ q?: string; page: number }>({ page: 0 });
  const search = useCallback((next: string | undefined) => setQuery({ q: next, page: 0 }), []);
  const result = useSearchEquipment(
    { q, page, size: PAGE_SIZE, sort: ["name,asc"] },
    { query: { placeholderData: keepPreviousData } },
  );
  const found = result.data?.data;
  const rows = (found?.content ?? []).map((item) => ({ item, depth: 0 }));

  const locations = useLocations();
  const place = (equipment: EquipmentView | undefined) => {
    for (const { site, locations: inSite } of locations.bySite) {
      const location = inSite.find((l) => l.id === equipment?.locationId);
      if (location) {
        return locations.bySite.length > 1 ? `${site.name} / ${location.name}` : location.name;
      }
    }
  };

  const { name, code } = useTreeColumns<EquipmentView>({
    onOpen: (id) => show({ equipment: rows.find(({ item }) => item.id === id)?.item }),
  });
  const columns: Column<Placed<EquipmentView>>[] = [
    name,
    code,
    {
      id: "location",
      header: t("equipment.location"),
      className: "hidden md:table-cell",
      cell: ({ item }) =>
        place(item) ?? (locations.ready ? <span className="text-muted-foreground">—</span> : null),
    },
    {
      id: "criticality",
      header: t("equipment.criticality"),
      className: "whitespace-nowrap",
      cell: ({ item }) => (item.criticality ? t(`equipment.levels.${item.criticality}`) : null),
    },
  ];
  // After a conflict the list holds the newer version of the record that is being edited.
  const opened = state?.content.equipment;
  const equipment = rows.find(({ item }) => opened && item.id === opened.id)?.item ?? opened;

  return (
    <section aria-label={t("tabs.equipment")} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-56 flex-1 sm:max-w-sm">
          <SearchBox
            label={t("equipment.search")}
            placeholder={t("equipment.searchPlaceholder")}
            value={q}
            onChange={search}
          />
        </div>
        <GlassButton
          type="button"
          size="md"
          material="tinted"
          className="bg-primary text-primary-foreground"
          icon={<Plus aria-hidden />}
          onClick={() => show({})}
        >
          {t("equipment.new")}
        </GlassButton>
      </div>
      {result.isError || locations.failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t("loadError")}
        </p>
      ) : null}
      {result.isError ? null : (
        <DataTable
          label={t("tabs.equipment")}
          columns={columns}
          rows={rows}
          rowKey={({ item }) => item.id ?? ""}
          loading={result.isPending}
          stale={result.isPlaceholderData}
          empty={t(q ? "equipment.noMatch" : "equipment.empty")}
        />
      )}
      <Pager
        page={page}
        pages={found?.totalPages ?? 0}
        onChange={(next) => setQuery({ q, page: next })}
      />
      <GlassDialog open={state?.open ?? false} onOpenChange={(open) => (open ? null : close())}>
        <GlassDialogContent>
          {state ? (
            <EquipmentForm
              key={state.turn}
              locations={locations}
              equipment={equipment}
              place={place(equipment)}
              onClose={close}
            />
          ) : null}
        </GlassDialogContent>
      </GlassDialog>
    </section>
  );
}
