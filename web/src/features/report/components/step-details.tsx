"use client";

import { useListCatalogCategories, useSearchCatalogEquipment } from "@isg/api-client";
import { Mic, Square, Wrench, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import { useDictation } from "../use-dictation";

export type EquipmentChoice = { id: string; name: string };

type Props = {
  description: string;
  onDescription: (value: string) => void;
  categoryId?: string;
  onCategory: (id: string | undefined) => void;
  equipment?: EquipmentChoice;
  onEquipment: (choice: EquipmentChoice | undefined) => void;
  /** Equipment already known from a QR label: the search is not offered then. */
  equipmentFromQr: boolean;
};

const field =
  "rounded-2xl border border-border/70 bg-card/70 px-4 text-base backdrop-blur outline-none transition-shadow placeholder:text-muted-foreground/70 focus:border-primary/50 focus:ring-3 focus:ring-ring/30 sm:text-sm";

export function StepDetails(props: Props) {
  const t = useTranslations("report.details");
  const dictation = useDictation((text) =>
    props.onDescription(
      `${props.description}${props.description && !props.description.endsWith(" ") ? " " : ""}${text}`.slice(
        0,
        2000,
      ),
    ),
  );
  const categories = useListCatalogCategories({ query: { staleTime: 10 * 60_000 } });
  const options = useMemo(() => {
    const all = categories.data?.data ?? [];
    const roots = all.filter((c) => !c.parentId);
    return roots.map((root) => ({ root, children: all.filter((c) => c.parentId === root.id) }));
  }, [categories.data]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="report-description" className="text-sm font-medium">
            {t("description")}
          </label>
          {dictation.supported ? (
            <button
              type="button"
              onClick={dictation.listening ? dictation.stop : dictation.start}
              aria-pressed={dictation.listening}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                dictation.listening
                  ? "bg-primary text-primary-foreground shadow-[0_0_0_6px_color-mix(in_srgb,var(--brand-red)_20%,transparent)]"
                  : "bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground",
              )}
            >
              {dictation.listening ? (
                <Square className="size-3.5" aria-hidden />
              ) : (
                <Mic className="size-3.5" aria-hidden />
              )}
              {dictation.listening ? t("stopDictation") : t("dictate")}
            </button>
          ) : null}
        </div>
        <div className="relative">
          <textarea
            id="report-description"
            value={props.description}
            onChange={(e) => props.onDescription(e.target.value)}
            maxLength={2000}
            rows={5}
            required
            placeholder={t("descriptionPlaceholder")}
            className={cn(field, "w-full resize-none py-3 leading-relaxed")}
          />
          {dictation.interim ? (
            <p
              className="pointer-events-none absolute inset-x-4 bottom-3 truncate text-sm text-muted-foreground italic"
              aria-live="polite"
            >
              {dictation.interim}
            </p>
          ) : null}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span aria-live="polite">{dictation.listening ? t("listening") : ""}</span>
          <span>{props.description.length}/2000</span>
        </div>
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t("category")}</span>
        <select
          value={props.categoryId ?? ""}
          onChange={(e) => props.onCategory(e.target.value || undefined)}
          className={cn(field, "h-12 appearance-none")}
        >
          <option value="">{t("noCategory")}</option>
          {options.map(({ root, children }) =>
            children.length > 0 ? (
              <optgroup key={root.id} label={root.name}>
                <option value={root.id}>{root.name}</option>
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={root.id} value={root.id}>
                {root.name}
              </option>
            ),
          )}
        </select>
      </label>

      {props.equipmentFromQr ? null : (
        <EquipmentField value={props.equipment} onChange={props.onEquipment} />
      )}
    </div>
  );
}

function EquipmentField({
  value,
  onChange,
}: {
  value?: EquipmentChoice;
  onChange: (c: EquipmentChoice | undefined) => void;
}) {
  const t = useTranslations("report.details");
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim());
  const results = useSearchCatalogEquipment(
    { q: deferred },
    { query: { enabled: deferred.length >= 2, staleTime: 60_000 } },
  );
  const items = results.data?.data ?? [];

  if (value) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{t("equipment")}</span>
        <div className="flex items-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 px-4 py-3">
          <Wrench className="size-4 text-primary-text" aria-hidden />
          <span className="flex-1 text-sm font-medium">{value.name}</span>
          <button
            type="button"
            onClick={() => onChange(undefined)}
            aria-label={t("noEquipment")}
            className="rounded-full p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="report-equipment" className="text-sm font-medium">
        {t("equipment")}
      </label>
      <input
        id="report-equipment"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("equipmentPlaceholder")}
        autoComplete="off"
        role="combobox"
        aria-expanded={deferred.length >= 2}
        aria-controls="report-equipment-results"
        className={cn(field, "h-12")}
      />
      {deferred.length >= 2 ? (
        <ul
          id="report-equipment-results"
          role="listbox"
          className="flex max-h-56 animate-in flex-col overflow-y-auto rounded-2xl border border-border/70 bg-popover/95 p-1.5 shadow-lg backdrop-blur fade-in"
        >
          {items.length === 0 && !results.isFetching ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">{t("noEquipment")}</li>
          ) : null}
          {items.map((item) => (
            <li key={item.id} role="option" aria-selected={false}>
              <button
                type="button"
                onClick={() => onChange({ id: item.id!, name: item.name ?? "" })}
                className="flex w-full flex-col items-start rounded-xl px-3 py-2 text-left hover:bg-foreground/5"
              >
                <span className="text-sm font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  {item.code}
                  {item.locationName ? ` · ${item.locationName}` : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
