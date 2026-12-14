"use client";

import {
  activateCategory,
  CategoryViewDefaultPriority,
  createCategory,
  deactivateCategory,
  getListCatalogCategoriesQueryKey,
  getListCategoriesQueryKey,
  updateCategory,
  type CategoryView,
  type UnitView,
} from "@isg/api-client";
import { useTranslations } from "next-intl";

import { ifMatch } from "@/features/isg/command-error";

import { CodeField, NameField, SelectField, TreeOptions } from "../record-fields";
import { RecordForm } from "../record-form";
import { useFields } from "../use-fields";

const PRIORITIES = Object.values(CategoryViewDefaultPriority);
const REFRESH = [getListCategoriesQueryKey(), getListCatalogCategoriesQueryKey()];

export function CategoryForm({
  categories,
  units,
  category,
  parentId = "",
  onClose,
}: {
  categories: readonly CategoryView[];
  units: readonly UnitView[];
  /** The category to edit; without one a new category is created. */
  category?: CategoryView;
  /** The parent chosen in advance for a new category. */
  parentId?: string;
  onClose: () => void;
}) {
  const t = useTranslations("admin.organization");
  const tPriority = useTranslations("isg.priority");
  const id = category?.id ?? "";
  const { values, set, wrong, check } = useFields(
    {
      code: category?.code ?? "",
      name: category?.name ?? "",
      parentId,
      unitId: category?.defaultUnitId ?? "",
      priority: category?.defaultPriority ?? "",
    },
    category?.version,
  );
  const parent = categories.find((other) => other.id === category?.parentId);
  const options = () => ({ headers: ifMatch(category?.version) });
  const save = () => {
    const body = {
      name: values.name.trim(),
      defaultUnitId: values.unitId || undefined,
      defaultPriority: (values.priority || undefined) as CategoryViewDefaultPriority | undefined,
    };
    return category
      ? updateCategory(id, body, options())
      : createCategory({
          ...body,
          code: values.code.trim(),
          parentId: values.parentId || undefined,
        });
  };

  return (
    <RecordForm
      title={t(category ? "categories.edit" : "categories.new")}
      description={
        category ? (
          <>
            <span className="font-mono text-xs font-semibold">{category.code}</span>
            {parent ? ` · ${t("under", { name: parent.name ?? "" })}` : null}
          </>
        ) : (
          t("categories.description")
        )
      }
      refresh={REFRESH}
      check={check}
      save={save}
      availability={
        category && {
          active: category.active ?? false,
          warning: t("categories.deactivateWarning"),
          activate: () => activateCategory(id, options()),
          deactivate: () => deactivateCategory(id, options()),
        }
      }
      onClose={onClose}
    >
      {category ? null : (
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
      {category ? null : (
        <SelectField
          id="category-parent"
          label={t("categories.parent")}
          hint={t("fields.parentHint")}
          none={t("categories.noParent")}
          value={values.parentId}
          onChange={(value) => set("parentId", value)}
        >
          <TreeOptions items={categories} />
        </SelectField>
      )}
      <SelectField
        id="category-unit"
        label={t("categories.unit")}
        none={t("categories.noDefault")}
        value={values.unitId}
        onChange={(value) => set("unitId", value)}
      >
        <TreeOptions items={units} chosen={values.unitId} />
      </SelectField>
      <SelectField
        id="category-priority"
        label={t("categories.priority")}
        hint={t("categories.defaultsHint")}
        none={t("categories.noDefault")}
        value={values.priority}
        onChange={(value) => set("priority", value)}
      >
        {PRIORITIES.map((priority) => (
          <option key={priority} value={priority}>
            {priority} {tPriority(priority)}
          </option>
        ))}
      </SelectField>
    </RecordForm>
  );
}
