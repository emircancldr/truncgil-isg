"use client";

import { useListCatalogCategories, useListCatalogSites } from "@isg/api-client";
import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import { TYPES, VIEWS, type QueueFilters } from "./queue-filters";

export const field =
  "h-11 rounded-2xl border border-border/70 bg-card/70 px-3.5 text-base backdrop-blur outline-none transition-shadow placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-3 focus:ring-ring/30 sm:text-sm";

type Props = {
  filters: QueueFilters;
  onChange: (next: Partial<QueueFilters>) => void;
};

/** Status, type, site and category filters and the description search of the queue. */
export function QueueToolbar({ filters, onChange }: Props) {
  const t = useTranslations();
  const sites = useListCatalogSites({ query: { staleTime: 10 * 60_000 } });
  const categories = useListCatalogCategories({ query: { staleTime: 10 * 60_000 } });
  const [text, setText] = useState(filters.q ?? "");

  // Search as the user types, but only once they pause.
  useEffect(() => {
    const value = text.trim() || undefined;
    if (value === filters.q) return;
    const timer = setTimeout(() => onChange({ q: value }), 350);
    return () => clearTimeout(timer);
  }, [text, filters.q, onChange]);

  const select = (key: "view" | "type" | "siteId" | "categoryId") => ({
    value: (filters[key] as string | undefined) ?? "",
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
      onChange({ [key]: e.target.value || undefined } as Partial<QueueFilters>),
  });

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1.4fr)_repeat(4,minmax(0,1fr))]">
      <label className="relative sm:col-span-2 lg:col-span-1">
        <span className="sr-only">{t("isg.queue.search")}</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("isg.queue.searchPlaceholder")}
          className={cn(field, "w-full pr-10 pl-10")}
        />
        {text ? (
          <button
            type="button"
            onClick={() => setText("")}
            aria-label={t("isg.queue.clearSearch")}
            className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </label>

      <label>
        <span className="sr-only">{t("isg.queue.status")}</span>
        <select {...select("view")} value={filters.view} className={cn(field, "w-full")}>
          {VIEWS.map((view) => (
            <option key={view} value={view}>
              {t(`isg.queue.views.${view}`)}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="sr-only">{t("isg.queue.type")}</span>
        <select {...select("type")} className={cn(field, "w-full")}>
          <option value="">{t("isg.queue.allTypes")}</option>
          {TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`report.types.${type}.label`)}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="sr-only">{t("isg.queue.site")}</span>
        <select {...select("siteId")} className={cn(field, "w-full")}>
          <option value="">{t("isg.queue.allSites")}</option>
          {(sites.data?.data ?? []).map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="sr-only">{t("isg.queue.category")}</span>
        <select {...select("categoryId")} className={cn(field, "w-full")}>
          <option value="">{t("isg.queue.allCategories")}</option>
          {(categories.data?.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.parentId ? `— ${category.name}` : category.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
