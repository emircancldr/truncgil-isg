"use client";

import {
  activateEquipment,
  createEquipment,
  deactivateEquipment,
  EquipmentViewCriticality,
  getSearchCatalogEquipmentQueryKey,
  getSearchEquipmentQueryKey,
  updateEquipment,
  useListUnits,
  type EquipmentView,
} from "@isg/api-client";
import { useTranslations } from "next-intl";

import { ifMatch } from "@/features/isg/command-error";

import { CodeField, NameField, SelectField, TextField, TreeOptions } from "../record-fields";
import { RecordForm } from "../record-form";
import { useFields } from "../use-fields";
import type { useLocations } from "./use-locations";

const CRITICALITIES = Object.values(EquipmentViewCriticality);
const REFRESH = [getSearchEquipmentQueryKey(), getSearchCatalogEquipmentQueryKey()];

export function EquipmentForm({
  locations,
  equipment,
  place,
  onClose,
}: {
  locations: ReturnType<typeof useLocations>;
  /** The equipment to edit; without it a new one is created. */
  equipment?: EquipmentView;
  /** Where the existing equipment stands. */
  place?: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.organization");
  const units = useListUnits().data?.data ?? [];
  const id = equipment?.id ?? "";
  const { values, set, wrong, check } = useFields(
    {
      code: equipment?.code ?? "",
      name: equipment?.name ?? "",
      type: equipment?.type ?? "",
      criticality: equipment?.criticality ?? "MEDIUM",
      unitId: equipment?.unitId ?? "",
      locationId: equipment?.locationId ?? "",
    },
    equipment?.version,
  );
  const nowhere = locations.ready && locations.bySite.every((site) => !site.locations.length);
  const options = () => ({ headers: ifMatch(equipment?.version) });
  const save = () => {
    const body = {
      name: values.name.trim(),
      type: values.type.trim() || undefined,
      criticality: values.criticality as EquipmentViewCriticality,
      unitId: values.unitId || undefined,
    };
    return equipment
      ? updateEquipment(id, body, options())
      : createEquipment({ ...body, code: values.code.trim(), locationId: values.locationId });
  };

  return (
    <RecordForm
      title={t(equipment ? "equipment.edit" : "equipment.new")}
      description={
        equipment ? (
          <>
            <span className="font-mono text-xs font-semibold">{equipment.code}</span>
            {place ? ` · ${place}` : null}
          </>
        ) : (
          t("equipment.description")
        )
      }
      refresh={REFRESH}
      check={check}
      save={save}
      availability={
        equipment && {
          active: equipment.active ?? false,
          warning: t("equipment.deactivateWarning"),
          activate: () => activateEquipment(id, options()),
          deactivate: () => deactivateEquipment(id, options()),
        }
      }
      onClose={onClose}
    >
      {equipment ? null : (
        <>
          <CodeField
            value={values.code}
            wrong={wrong("code")}
            onChange={(value) => set("code", value)}
          />
          <SelectField
            id="equipment-location"
            label={t("equipment.location")}
            hint={t(nowhere ? "equipment.noLocations" : "fields.parentHint")}
            error={wrong("locationId") ? t("equipment.locationInvalid") : null}
            none={t("equipment.chooseLocation")}
            value={values.locationId}
            onChange={(value) => set("locationId", value)}
          >
            {locations.bySite.map(({ site, locations: inSite }) =>
              site.active ? (
                <optgroup key={site.id} label={site.name}>
                  <TreeOptions items={inSite} />
                </optgroup>
              ) : null,
            )}
          </SelectField>
        </>
      )}
      <NameField
        value={values.name}
        wrong={wrong("name")}
        onChange={(value) => set("name", value)}
      />
      <TextField
        id="equipment-type"
        label={t("equipment.type")}
        hint={t("equipment.typeHint")}
        max={64}
        value={values.type}
        onChange={(value) => set("type", value)}
      />
      <SelectField
        id="equipment-criticality"
        label={t("equipment.criticality")}
        value={values.criticality}
        onChange={(value) => set("criticality", value)}
      >
        {CRITICALITIES.map((level) => (
          <option key={level} value={level}>
            {t(`equipment.levels.${level}`)}
          </option>
        ))}
      </SelectField>
      <SelectField
        id="equipment-unit"
        label={t("equipment.unit")}
        none={t("equipment.noUnit")}
        value={values.unitId}
        onChange={(value) => set("unitId", value)}
      >
        <TreeOptions items={units} chosen={values.unitId} />
      </SelectField>
    </RecordForm>
  );
}
