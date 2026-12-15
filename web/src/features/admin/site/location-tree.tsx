"use client";

import type { LocationView } from "@isg/api-client";
import { CornerDownRight, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { asTree } from "../organization/tree";

const focusRing = "focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none";

/** The site's buildings, floors and rooms, indented by level. */
export function LocationTree({
  locations,
  onOpen,
  onAddUnder,
}: {
  locations: readonly LocationView[];
  onOpen: (id: string) => void;
  onAddUnder: (id: string) => void;
}) {
  const t = useTranslations("admin.site.locations");
  const tRecord = useTranslations("admin.organization");
  const [all, setAll] = useState(false);
  const active = locations.filter((location) => location.active);
  const inactive = locations.length - active.length;

  return (
    <div className="flex min-h-0 flex-col gap-2">
      {inactive > 0 ? (
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={all}
            onChange={() => setAll(!all)}
            className="size-4 accent-primary"
          />
          {tRecord("showInactive", { count: inactive })}
        </label>
      ) : null}
      {active.length === 0 ? <p className="text-sm text-muted-foreground">{t("empty")}</p> : null}
      <ul aria-label={t("title")} className="-mx-1.5 min-h-0 overflow-y-auto lg:max-h-[52dvh]">
        {asTree(all ? locations : active).map(({ item, depth }) => {
          const { id = "", name = "", type } = item;
          return (
            <li
              key={id}
              className="flex items-center gap-1 rounded-xl hover:bg-primary/5"
              style={{ paddingLeft: `${depth * 1.1}rem` }}
            >
              {depth > 0 ? (
                <CornerDownRight
                  className="ml-1 size-3.5 shrink-0 text-muted-foreground/60"
                  aria-hidden
                />
              ) : null}
              <button
                type="button"
                onClick={() => onOpen(id)}
                className={cn("min-w-0 flex-1 rounded-xl px-1.5 py-2 text-left", focusRing)}
              >
                <span
                  className={cn(
                    "block truncate text-sm font-medium",
                    !item.active && "text-muted-foreground",
                  )}
                >
                  {name}
                </span>{" "}
                {/* The space keeps the name and the details apart in the button's spoken name. */}
                <span className="block text-xs text-muted-foreground">
                  {[
                    type ? t(`types.${type}`) : null,
                    item.area ? null : t("notDrawn"),
                    item.active ? null : tRecord("inactive"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
              {item.active ? (
                <button
                  type="button"
                  onClick={() => onAddUnder(id)}
                  aria-label={tRecord("addUnder", { name })}
                  title={tRecord("addUnder", { name })}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-primary/10 hover:text-primary-text",
                    focusRing,
                  )}
                >
                  <Plus className="size-4" aria-hidden />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
