"use client";

import {
  activateUnit,
  createUnit,
  deactivateUnit,
  getListCatalogUnitsQueryKey,
  getListUnitsQueryKey,
  updateUnit,
  UnitViewType,
  type UnitView,
} from "@isg/api-client";
import { useTranslations } from "next-intl";

import { ifMatch } from "@/features/isg/command-error";

import { CodeField, NameField, SelectField, TreeOptions } from "../record-fields";
import { RecordForm } from "../record-form";
import { useFields } from "../use-fields";

const TYPES = Object.values(UnitViewType);
const REFRESH = [getListUnitsQueryKey(), getListCatalogUnitsQueryKey()];

export function UnitForm({
  units,
  unit,
  parentId = "",
  onClose,
}: {
  units: readonly UnitView[];
  /** The unit to edit; without one a new unit is created. */
  unit?: UnitView;
  /** The parent chosen in advance for a new unit. */
  parentId?: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.organization");
  const id = unit?.id ?? "";
  const { values, set, wrong, check } = useFields(
    { code: unit?.code ?? "", name: unit?.name ?? "", type: "UNIT", parentId },
    unit?.version,
  );
  const parent = units.find((other) => other.id === unit?.parentId);
  const options = () => ({ headers: ifMatch(unit?.version) });

  return (
    <RecordForm
      title={t(unit ? "units.edit" : "units.new")}
      description={
        unit ? (
          <>
            <span className="font-mono text-xs font-semibold">{unit.code}</span>{" "}
            {unit.type ? t(`units.types.${unit.type}`) : null}
            {parent ? ` · ${t("under", { name: parent.name ?? "" })}` : null}
          </>
        ) : (
          t("units.description")
        )
      }
      refresh={REFRESH}
      check={check}
      save={() =>
        unit
          ? updateUnit(id, { name: values.name.trim() }, options())
          : createUnit({
              code: values.code.trim(),
              name: values.name.trim(),
              type: values.type as UnitViewType,
              parentId: values.parentId || undefined,
            })
      }
      availability={
        unit && {
          active: unit.active ?? false,
          warning: t("units.deactivateWarning"),
          activate: () => activateUnit(id, options()),
          deactivate: () => deactivateUnit(id, options()),
        }
      }
      onClose={onClose}
    >
      {unit ? null : (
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
      {unit ? null : (
        <>
          <SelectField
            id="unit-type"
            label={t("units.type")}
            value={values.type}
            onChange={(value) => set("type", value)}
          >
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`units.types.${type}`)}
              </option>
            ))}
          </SelectField>
          <SelectField
            id="unit-parent"
            label={t("units.parent")}
            hint={t("fields.parentHint")}
            none={t("units.noParent")}
            value={values.parentId}
            onChange={(value) => set("parentId", value)}
          >
            <TreeOptions items={units} />
          </SelectField>
        </>
      )}
    </RecordForm>
  );
}
