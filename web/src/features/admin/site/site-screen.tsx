"use client";

import { useGetLocationTree, useListSites, type LocationView } from "@isg/api-client";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";

import { GlassCard } from "@/components/liquid-glass";

import { LocationForm } from "./location-form";
import { useOutline, type Polygon } from "./outline";
import { SiteForm } from "./site-form";
import { SitePanel, type Editing } from "./site-panel";

const SiteMap = dynamic(() => import("./map/site-map"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse rounded-[22px] bg-foreground/5" />,
});

const NOTHING: readonly Polygon[] = [];
const NO_LOCATIONS: readonly LocationView[] = [];
const areaOf = (location: LocationView | undefined) =>
  location?.area?.coordinates ? [location.area.coordinates] : NOTHING;

/** Sites and their locations, edited in the panel and drawn on the map next to it. */
export function SiteScreen() {
  const t = useTranslations("admin.site");
  const [siteId, setSiteId] = useState<string>();
  // `turn` gives every opening a fresh form, also when the same record is opened again.
  const [{ editing, turn }, setEditing] = useState<{ editing: Editing | null; turn: number }>({
    editing: null,
    turn: 0,
  });
  const edit = (next: Editing | null) =>
    setEditing((old) => ({ editing: next, turn: old.turn + 1 }));

  const sitesQuery = useListSites();
  const sites = sitesQuery.data?.data ?? [];
  const site =
    sites.find(({ id }) => id === siteId) ?? sites.find(({ active }) => active) ?? sites[0];
  const tree = useGetLocationTree(
    { siteId: site?.id ?? "" },
    { query: { enabled: Boolean(site?.id) } },
  );
  const locations = tree.data?.data ?? NO_LOCATIONS;

  const editedSite = editing?.kind === "site" && editing.id ? site : undefined;
  const location =
    editing?.kind === "location" ? locations.find(({ id }) => id && id === editing.id) : undefined;
  const record = editedSite ?? location;
  const outline = useOutline(
    `${turn}/${record?.version ?? ""}`,
    editedSite ? (editedSite.boundary?.coordinates ?? NOTHING) : areaOf(location),
  );

  // The record being edited, else its parent, else the whole site.
  const parentId = editing?.kind === "location" ? (editing.parentId ?? location?.parentId) : "";
  const near = [areaOf(location), areaOf(locations.find(({ id }) => id === parentId))].find(
    (shape) => shape.length > 0,
  );
  const focus = near ?? site?.boundary?.coordinates ?? NOTHING;
  // A new site is drawn where the map already is, so the administrator can look for it first.
  const stay = editing?.kind === "site" && !editing.id;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <GlassCard className="order-last flex animate-rise-in flex-col gap-4 rounded-[28px] p-5 lg:order-first">
          {sitesQuery.isError || tree.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {t("loadError")}
            </p>
          ) : sitesQuery.isPending ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : editing?.kind === "site" ? (
            <SiteForm
              key={turn}
              site={editedSite}
              outline={outline}
              onCreated={setSiteId}
              onClose={() => edit(null)}
            />
          ) : editing?.kind === "location" && site?.id ? (
            <LocationForm
              key={turn}
              siteId={site.id}
              locations={locations}
              location={location}
              parentId={editing.parentId}
              outline={outline}
              onClose={() => edit(null)}
            />
          ) : (
            <SitePanel
              sites={sites}
              site={site}
              locations={locations}
              onSite={setSiteId}
              onEdit={edit}
            />
          )}
        </GlassCard>
        <div className="relative h-[55dvh] lg:sticky lg:top-20 lg:h-[calc(100dvh-12rem)]">
          <SiteMap
            site={site}
            locations={locations}
            editing={editing !== null}
            editedId={record?.id}
            polygons={outline.drawing === "replace" ? NOTHING : outline.polygons}
            drawing={outline.drawing !== null}
            onOutline={outline.update}
            onPick={(id) => edit({ kind: "location", id })}
            focus={stay ? NOTHING : focus}
          />
          {outline.drawing ? (
            <p className="pointer-events-none absolute inset-x-3 top-3 mx-auto w-fit max-w-[80%] rounded-full bg-foreground/85 px-4 py-2 text-center text-sm font-medium text-background shadow-lg">
              {t("map.draw")}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
