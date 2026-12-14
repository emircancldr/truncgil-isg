"use client";

import { useSearchEquipment, type EquipmentView } from "@isg/api-client";
import { keepPreviousData } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import { DataTable, type Column } from "@/components/data-table";
import { Pager } from "@/components/pager";

import { SearchBox } from "../search-box";
import { PickBox } from "./pick-box";
import { isPrintable, type Picks } from "./use-picks";

const PAGE_SIZE = 50;

/** Equipment to tick for printing, searched and paged on the server. */
export function EquipmentPicks({
  place,
  picks,
}: {
  /** Names the location a piece of equipment is in, once the locations are known. */
  place: (locationId: string | undefined) => string | undefined;
  picks: Picks;
}) {
  const t = useTranslations("admin.qr.equipment");
  const tRecord = useTranslations("admin.organization");
  const [{ q, page }, setQuery] = useState<{ q?: string; page: number }>({ page: 0 });
  const search = useCallback((next: string | undefined) => setQuery({ q: next, page: 0 }), []);
  const result = useSearchEquipment(
    { q, page, size: PAGE_SIZE, sort: ["name,asc"] },
    { query: { placeholderData: keepPreviousData } },
  );
  const found = result.data?.data;
  const rows = found?.content ?? [];
  const visible = rows.filter(isPrintable).flatMap((item) => item.id ?? []);
  const all = visible.length > 0 && visible.every(picks.has);

  const columns: Column<EquipmentView>[] = [
    {
      id: "pick",
      header: (
        <PickBox
          label={t("page")}
          checked={all}
          some={visible.some(picks.has)}
          disabled={visible.length === 0}
          onChange={() => picks.set(visible, !all)}
        />
      ),
      className: "w-10 pr-0",
      cell: (item) => (
        <PickBox
          label={t("one", { name: item.name ?? "" })}
          checked={picks.has(item.id ?? "")}
          disabled={!isPrintable(item)}
          onChange={() => picks.set([item.id ?? ""], !picks.has(item.id ?? ""))}
        />
      ),
    },
    {
      id: "name",
      header: tRecord("fields.name"),
      className: "min-w-40",
      cell: (item) => (
        <div className="flex flex-col">
          <span className={item.active ? "font-medium" : "text-muted-foreground"}>{item.name}</span>
          <span className="text-xs text-muted-foreground">
            {item.active ? place(item.locationId) : tRecord("inactive")}
          </span>
        </div>
      ),
    },
    {
      id: "code",
      header: tRecord("fields.code"),
      className: "hidden whitespace-nowrap sm:table-cell",
      cell: (item) => <span className="font-mono text-xs">{item.code}</span>,
    },
  ];

  return (
    <section aria-labelledby="qr-equipment" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="qr-equipment" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <div className="min-w-56 flex-1 sm:max-w-xs">
          <SearchBox
            label={tRecord("equipment.search")}
            placeholder={tRecord("equipment.searchPlaceholder")}
            value={q}
            onChange={search}
          />
        </div>
      </div>
      {result.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {tRecord("loadError")}
        </p>
      ) : (
        <DataTable
          label={t("title")}
          columns={columns}
          rows={rows}
          rowKey={(item) => item.id ?? ""}
          loading={result.isPending}
          stale={result.isPlaceholderData}
          empty={q ? tRecord("equipment.noMatch") : t("empty")}
        />
      )}
      <Pager
        page={page}
        pages={found?.totalPages ?? 0}
        onChange={(next) => setQuery({ q, page: next })}
      />
    </section>
  );
}
