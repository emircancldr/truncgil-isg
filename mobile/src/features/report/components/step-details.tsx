import { useSearchCatalogEquipment } from "@isg/api-client";
import { useDeferredValue, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ChoiceField, type Choice } from "@/components/choice-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import { CategoryField } from "./category-field";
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
      onRetry={enabled && results.isError ? () => void results.refetch() : undefined}
    />
  );
}

const styles = StyleSheet.create({ step: { gap: spacing.xl } });
