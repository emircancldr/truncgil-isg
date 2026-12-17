import { useListCatalogCategories, useSearchCatalogEquipment } from "@isg/api-client";
import { useDeferredValue, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ChoiceField, type Choice } from "@/components/choice-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import { DescriptionField } from "./description-field";

type Props = {
  description: string;
  onDescription: (value: string) => void;
  category?: Choice;
  onCategory: (choice: Choice | undefined) => void;
  equipment?: Choice;
  onEquipment: (choice: Choice | undefined) => void;
};

/** Last step: the description, and the category and equipment for those who know them. */
export function StepDetails(props: Props) {
  return (
    <View style={styles.step}>
      <DescriptionField value={props.description} onChange={props.onDescription} />
      <CategoryField value={props.category} onChange={props.onCategory} />
      <EquipmentField value={props.equipment} onChange={props.onEquipment} />
    </View>
  );
}

type FieldProps = { value?: Choice; onChange: (choice: Choice | undefined) => void };

const lower = (text: string) => text.toLocaleLowerCase("tr");

function CategoryField(props: FieldProps) {
  const t = tr.report.details;
  const [query, setQuery] = useState("");
  const { data, isPending } = useListCatalogCategories({ query: { staleTime: 10 * 60_000 } });
  // Each main category followed by its own, which carry its name below theirs.
  const all = useMemo(() => {
    const categories = data?.data ?? [];
    return categories
      .filter((c) => !c.parentId)
      .flatMap((root) => [root, ...categories.filter((c) => c.parentId === root.id)])
      .map((c): Choice => ({
        id: c.id ?? "",
        title: c.name ?? "",
        subtitle: categories.find((parent) => parent.id === c.parentId)?.name,
      }));
  }, [data]);
  const wanted = lower(query.trim());
  return (
    <ChoiceField
      {...props}
      label={t.category}
      placeholder={t.noCategory}
      searchLabel={t.categorySearch}
      query={query}
      onQuery={setQuery}
      choices={all.filter((c) => lower(`${c.title} ${c.subtitle ?? ""}`).includes(wanted))}
      emptyText={isPending ? tr.lists.loading : t.noMatch}
    />
  );
}

function EquipmentField(props: FieldProps) {
  const t = tr.report.details;
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim());
  const enabled = q.length >= 2;
  const results = useSearchCatalogEquipment({ q }, { query: { enabled, staleTime: 60_000 } });
  const found = enabled ? (results.data?.data ?? []) : [];
  return (
    <ChoiceField
      {...props}
      label={t.equipment}
      placeholder={t.noEquipment}
      searchLabel={t.equipmentSearch}
      query={query}
      onQuery={setQuery}
      choices={found.map((item) => ({
        id: item.id ?? "",
        title: item.name ?? "",
        subtitle: [item.code, item.locationName].filter(Boolean).join(" · "),
      }))}
      emptyText={!enabled ? t.typeMore : results.isFetching ? tr.lists.loading : t.noMatch}
    />
  );
}

const styles = StyleSheet.create({ step: { gap: spacing.xl } });
