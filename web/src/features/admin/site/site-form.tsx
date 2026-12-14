"use client";

import {
  activateSite,
  createSite,
  deactivateSite,
  getListCatalogAreasQueryKey,
  getListCatalogSitesQueryKey,
  getListSitesQueryKey,
  updateSite,
  type SiteView,
} from "@isg/api-client";
import { useTranslations } from "next-intl";

import { ifMatch } from "@/features/isg/command-error";

import { CodeField, NameField, TextField } from "../organization/record-fields";
import { RecordForm } from "../organization/record-form";
import { useFields } from "../organization/use-fields";
import type { Outline } from "./outline";
import { OutlineField } from "./outline-field";

const REFRESH = [
  getListSitesQueryKey(),
  getListCatalogSitesQueryKey(),
  getListCatalogAreasQueryKey(),
];

export function SiteForm({
  site,
  outline,
  onCreated,
  onClose,
}: {
  /** The site to edit; without one a new site is created. */
  site?: SiteView;
  outline: Outline;
  onCreated: (id: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations("admin.site.sites");
  const id = site?.id ?? "";
  const { values, set, wrong, check } = useFields(
    { code: site?.code ?? "", name: site?.name ?? "", address: site?.address ?? "" },
    site?.version,
  );
  const options = () => ({ headers: ifMatch(site?.version) });
  const save = async () => {
    const body = {
      name: values.name.trim(),
      address: values.address.trim() || undefined,
      boundary: outline.polygons.length
        ? { type: "MultiPolygon", coordinates: [...outline.polygons] }
        : undefined,
    };
    if (site) {
      await updateSite(id, body, options());
      return;
    }
    const { data } = await createSite({ ...body, code: values.code.trim() });
    if (data.id) onCreated(data.id);
  };

  return (
    <RecordForm
      inDialog={false}
      title={t(site ? "edit" : "new")}
      description={
        site ? (
          <span className="font-mono text-xs font-semibold">{site.code}</span>
        ) : (
          t("description")
        )
      }
      refresh={REFRESH}
      check={check}
      blocked={outline.drawing !== null}
      save={save}
      availability={
        site && {
          active: site.active ?? false,
          warning: t("deactivateWarning"),
          activate: () => activateSite(id, options()),
          deactivate: () => deactivateSite(id, options()),
        }
      }
      onClose={onClose}
    >
      {site ? null : (
        <CodeField
          value={values.code}
          wrong={wrong("code")}
          onChange={(value) => set("code", value)}
        />
      )}
      <NameField
        value={values.name}
        wrong={wrong("name")}
        onChange={(value) => set("name", value)}
      />
      <TextField
        id="site-address"
        label={t("address")}
        max={500}
        value={values.address}
        onChange={(value) => set("address", value)}
      />
      <OutlineField label={t("outline")} outline={outline} parts />
    </RecordForm>
  );
}
