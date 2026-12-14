"use client";

import { useTranslations } from "next-intl";

import { GlassCard } from "@/components/liquid-glass";

import type { SiteLocations, useLocations } from "../organization/equipment/use-locations";
import { asTree } from "../organization/tree";
import { PickBox } from "./pick-box";
import { isPrintable, type Picks } from "./use-picks";

/** Every area in use, site by site, to tick for printing. */
export function LocationPicks({
  locations,
  picks,
}: {
  locations: ReturnType<typeof useLocations>;
  picks: Picks;
}) {
  const t = useTranslations("admin.qr");
  const sites = locations.bySite
    .map(({ site, locations: inSite }) => ({ site, locations: inSite.filter(isPrintable) }))
    .filter((entry) => entry.locations.length > 0);

  return (
    <GlassCard className="animate-rise-in rounded-[28px] p-5">
      <section aria-labelledby="qr-locations" className="flex flex-col gap-3">
        <h2 id="qr-locations" className="text-lg font-semibold">
          {t("locations.title")}
        </h2>
        {!locations.ready && !locations.failed ? (
          <div className="h-48 animate-pulse rounded-2xl bg-foreground/5" />
        ) : sites.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("locations.empty")}</p>
        ) : (
          <div className="-mx-1.5 flex max-h-96 flex-col gap-4 overflow-y-auto lg:max-h-[60dvh]">
            {sites.map((entry) => (
              <SitePicks key={entry.site.id} {...entry} picks={picks} />
            ))}
          </div>
        )}
      </section>
    </GlassCard>
  );
}

const row = "flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-2 hover:bg-primary/5";

function SitePicks({ site, locations, picks }: SiteLocations & { picks: Picks }) {
  const t = useTranslations("admin");
  const ids = locations.flatMap((location) => location.id ?? []);
  const picked = ids.filter(picks.has).length;
  const all = picked === ids.length;
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{site.name}</legend>
      <label className={row}>
        <PickBox checked={all} some={picked > 0} onChange={() => picks.set(ids, !all)} />
        <span className="min-w-0 flex-1 text-sm font-semibold">
          {t("qr.locations.all", { site: site.name ?? "" })}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">{ids.length}</span>
      </label>
      {asTree(locations).map(({ item: { id = "", name, type }, depth }) => (
        <label key={id} className={row} style={{ paddingLeft: `${1.4 + depth * 1.1}rem` }}>
          <PickBox checked={picks.has(id)} onChange={() => picks.set([id], !picks.has(id))} />
          <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
          <span className="text-xs text-muted-foreground">
            {type ? t(`site.locations.types.${type}`) : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
