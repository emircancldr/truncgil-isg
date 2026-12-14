"use client";

import {
  activateLocation,
  createLocation,
  deactivateLocation,
  getGetLocationTreeQueryKey,
  getListCatalogAreasQueryKey,
  LocationViewType,
  updateLocation,
  type LocationView,
} from "@isg/api-client";
import { useTranslations } from "next-intl";

import { ifMatch } from "@/features/isg/command-error";

import { CodeField, NameField, SelectField, TreeOptions } from "../organization/record-fields";
import { RecordForm } from "../organization/record-form";
import { useFields } from "../organization/use-fields";
import type { Outline } from "./outline";
import { OutlineField } from "./outline-field";

const TYPES = Object.values(LocationViewType);
const REFRESH = [getGetLocationTreeQueryKey(), getListCatalogAreasQueryKey()];

/** What usually comes under a location of this type. */
const typeUnder = (parent: LocationView | undefined): LocationViewType =>
  !parent ? "BUILDING" : parent.type === "BUILDING" ? "FLOOR" : "ROOM";

export function LocationForm({
  siteId,
  locations,
  location,
  parentId = "",
  outline,
  onClose,
}: {
  siteId: string;
  locations: readonly LocationView[];
  /** The location to edit; without one a new location is created. */
  location?: LocationView;
  /** The parent chosen in advance for a new location. */
  parentId?: string;
  outline: Outline;
  onClose: () => void;
}) {
  const t = useTranslations("admin.site.locations");
  const tRecord = useTranslations("admin.organization");
  const id = location?.id ?? "";
  const byId = (wanted: string | undefined) => locations.find((other) => other.id === wanted);
  const { values, set, wrong, check } = useFields(
    {
      code: location?.code ?? "",
      name: location?.name ?? "",
      type: location?.type ?? typeUnder(byId(parentId)),
      parentId,
    },
    location?.version,
  );
  const parent = byId(location?.parentId);
  const options = () => ({ headers: ifMatch(location?.version) });
  const save = () => {
    const [shape] = outline.polygons;
    const body = {
      name: values.name.trim(),
      type: values.type as LocationViewType,
      area: shape ? { type: "Polygon", coordinates: shape } : undefined,
    };
    return location
      ? updateLocation(id, body, options())
      : createLocation({
          ...body,
          siteId,
          code: values.code.trim(),
          parentId: values.parentId || undefined,
        });
  };

  return (
    <RecordForm
      inDialog={false}
      title={t(location ? "edit" : "new")}
      description={
        location ? (
          <>
            <span className="font-mono text-xs font-semibold">{location.code}</span>
            {parent ? ` · ${tRecord("under", { name: parent.name ?? "" })}` : null}
          </>
        ) : (
          t("description")
        )
      }
      refresh={REFRESH}
      check={check}
      blocked={outline.drawing !== null}
      save={save}
      availability={
        location && {
          active: location.active ?? false,
          warning: t("deactivateWarning"),
          activate: () => activateLocation(id, options()),
          deactivate: () => deactivateLocation(id, options()),
        }
      }
      onClose={onClose}
    >
      {location ? null : (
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
      {location ? null : (
        <SelectField
          id="location-parent"
          label={t("parent")}
          hint={tRecord("fields.parentHint")}
          none={t("noParent")}
          value={values.parentId}
          onChange={(value) => set("parentId", value)}
        >
          <TreeOptions items={locations} />
        </SelectField>
      )}
      <SelectField
        id="location-type"
        label={t("type")}
        value={values.type}
        onChange={(value) => set("type", value)}
      >
        {TYPES.map((type) => (
          <option key={type} value={type}>
            {t(`types.${type}`)}
          </option>
        ))}
      </SelectField>
      <OutlineField label={t("outline")} outline={outline} />
    </RecordForm>
  );
}
