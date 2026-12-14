"use client";

import type { LocationView, SiteView } from "@isg/api-client";
import { Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { GlassButton } from "@/components/liquid-glass";

import { SelectField } from "../organization/record-fields";
import { LocationTree } from "./location-tree";

/** What is being edited: the site itself or one of its locations; without an id, a new one. */
export type Editing =
  { kind: "site"; id?: string } | { kind: "location"; id?: string; parentId?: string };

/** The site on screen and its locations, while nothing is being edited. */
export function SitePanel({
  sites,
  site,
  locations,
  onSite,
  onEdit,
}: {
  sites: readonly SiteView[];
  site: SiteView | undefined;
  locations: readonly LocationView[];
  onSite: (id: string) => void;
  onEdit: (editing: Editing) => void;
}) {
  const t = useTranslations("admin.site");
  const newSite = (
    <GlassButton
      type="button"
      size="sm"
      icon={<Plus aria-hidden />}
      onClick={() => onEdit({ kind: "site" })}
    >
      {t("sites.new")}
    </GlassButton>
  );
  if (!site) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">{t("sites.empty")}</p>
        {newSite}
      </div>
    );
  }
  return (
    <>
      <SelectField id="site" label={t("sites.label")} value={site.id ?? ""} onChange={onSite}>
        {sites.map(({ id, name = "", active }) => (
          <option key={id} value={id}>
            {active ? name : t("sites.inactive", { name })}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-wrap gap-2">
        <GlassButton
          type="button"
          size="sm"
          icon={<Pencil aria-hidden />}
          onClick={() => onEdit({ kind: "site", id: site.id })}
        >
          {t("sites.edit")}
        </GlassButton>
        {newSite}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-4">
        <h2 className="text-base font-semibold">{t("locations.title")}</h2>
        {site.active ? (
          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            className="bg-primary text-primary-foreground"
            icon={<Plus aria-hidden />}
            onClick={() => onEdit({ kind: "location" })}
          >
            {t("locations.new")}
          </GlassButton>
        ) : null}
      </div>
      <LocationTree
        locations={locations}
        onOpen={(id) => onEdit({ kind: "location", id })}
        onAddUnder={(parentId) => onEdit({ kind: "location", parentId })}
      />
    </>
  );
}
