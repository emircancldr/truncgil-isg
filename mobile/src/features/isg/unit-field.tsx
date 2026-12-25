import type { CatalogUnit } from "@isg/api-client";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { ChoiceField, type Choice } from "@/components/choice-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = {
  units: CatalogUnit[];
  loading: boolean;
  /** Reads the units again; set only when they could not be read. */
  onRetry?: () => void;
  value?: string;
  /** The value comes from the category, not from the specialist. */
  suggested: boolean;
  onChange: (id: string | undefined) => void;
};

const lower = (text: string) => text.toLocaleLowerCase("tr");

/** The unit that will do the work, picked from a searchable list. */
export function UnitField({ units, loading, onRetry, value, suggested, onChange }: Props) {
  const t = tr.isg.triage.convert;
  const [query, setQuery] = useState("");
  const choices = units.map((u): Choice => ({ id: u.id ?? "", title: u.name ?? "" }));
  const wanted = lower(query.trim());
  return (
    <View style={styles.field}>
      <ChoiceField
        label={t.unit}
        placeholder={t.chooseUnit}
        searchLabel={t.unitSearch}
        value={choices.find((c) => c.id === value)}
        onChange={(choice) => onChange(choice?.id)}
        choices={choices.filter((c) => lower(c.title).includes(wanted))}
        query={query}
        onQuery={setQuery}
        emptyText={loading ? t.unitsLoading : t.unitNone}
        onRetry={onRetry}
        clearable={false}
      />
      {suggested ? (
        <AppText variant="caption" color="textMuted">
          {t.suggested}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ field: { gap: spacing.sm } });
