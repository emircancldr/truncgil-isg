"use client";

import { getPrintQrLabelsUrl } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { GlassCard } from "@/components/liquid-glass";
import { DownloadButton } from "@/features/analytics/download";

import { useLocations } from "../organization/equipment/use-locations";
import { EquipmentPicks } from "./equipment-picks";
import { LocationPicks } from "./location-picks";
import { MAX_LABELS, pagesFor, usePicks, type Picks } from "./use-picks";

/** Printable QR labels for the ticked areas and equipment (FR-YNT-07). */
export function QrLabels() {
  const t = useTranslations("admin.qr");
  const locations = useLocations();
  const areas = usePicks();
  const equipment = usePicks();

  const place = (locationId: string | undefined) => {
    for (const { site, locations: inSite } of locations.bySite) {
      const name = inSite.find((location) => location.id === locationId)?.name;
      if (name) return locations.bySite.length > 1 ? `${site.name} / ${name}` : name;
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="animate-rise-in">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      {locations.failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t("locations.loadError")}
        </p>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <LocationPicks locations={locations} picks={areas} />
        <EquipmentPicks place={place} picks={equipment} />
      </div>
      <PrintBar areas={areas} equipment={equipment} />
    </div>
  );
}

/** How much paper the selection takes, and the file itself. */
function PrintBar({ areas, equipment }: { areas: Picks; equipment: Picks }) {
  const t = useTranslations("admin.qr");
  const count = areas.ids.size + equipment.ids.size;
  const tooMany = count > MAX_LABELS;
  return (
    <div className="sticky bottom-4 z-20">
      <GlassCard className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl px-5 py-3">
        <p role="status" className="min-w-0 flex-1 text-sm">
          {tooMany ? (
            <span className="font-medium text-destructive">
              {t("tooMany", { count, max: MAX_LABELS })}
            </span>
          ) : count > 0 ? (
            <span className="font-semibold">{t("count", { count, pages: pagesFor(count) })}</span>
          ) : (
            <span className="text-muted-foreground">{t("none")}</span>
          )}
        </p>
        {count > 0 ? (
          <button
            type="button"
            onClick={() => {
              areas.clear();
              equipment.clear();
            }}
            className="rounded text-sm font-medium text-primary-text hover:underline"
          >
            {t("clear")}
          </button>
        ) : null}
        <DownloadButton
          kind="pdf"
          label={t("download")}
          path={labelsUrl([...areas.ids], [...equipment.ids])}
          fallbackName="qr-etiketleri.pdf"
          disabled={count === 0 || tooMany}
        />
      </GlassCard>
    </div>
  );
}

/** Comma separated ids: naming the parameter for each would make a long address half again as long. */
export function labelsUrl(locationIds: readonly string[], equipmentIds: readonly string[]) {
  const params = Object.entries({ locationIds, equipmentIds })
    .filter(([, ids]) => ids.length > 0)
    .map(([name, ids]) => `${name}=${ids.join(",")}`);
  return [getPrintQrLabelsUrl(), params.join("&")].filter(Boolean).join("?");
}
