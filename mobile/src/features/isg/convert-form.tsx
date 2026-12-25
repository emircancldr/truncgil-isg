import {
  useListCatalogCategories,
  useListCatalogUnits,
  useListSlaPolicies,
  type Convert,
  type ReportDetail,
} from "@isg/api-client";
import {
  defaultTitle,
  FALLBACK_PRIORITY,
  previewDueDates,
  PRIORITIES,
  suggestRouting,
  TITLE_MAX,
  wholeUnits,
  type Priority,
} from "@isg/api-client/triage";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Glass } from "@/components/glass/glass";
import { RadioList } from "@/components/radio-list";
import { TextField } from "@/components/text-field";
import { CategoryField } from "@/features/report/components/category-field";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { radius, spacing } from "@/theme/theme";

import { UnitField } from "./unit-field";

const LOOKUP = { query: { staleTime: 10 * 60_000 } };

type Props = { report: ReportDetail; busy: boolean; onSend: (body: Convert) => void };

/**
 * Opens a work order from the report (UAT-04). Unit and priority follow the category until the
 * specialist changes them; the due dates shown are those the SLA policy will set.
 */
export function ConvertForm({ report, busy, onSend }: Props) {
  const t = tr.isg.triage.convert;
  const categories = useListCatalogCategories(LOOKUP);
  const units = useListCatalogUnits(LOOKUP);
  const sla = useListSlaPolicies(LOOKUP);

  const [title, setTitle] = useState(() => defaultTitle(report.description));
  const [categoryId, setCategoryId] = useState(report.categoryId);
  const [chosenUnit, setChosenUnit] = useState<string>();
  const [chosenPriority, setChosenPriority] = useState<Priority>();
  const [interim, setInterim] = useState("");
  const [touched, setTouched] = useState(false);

  const allCategories = categories.data?.data ?? [];
  const category = allCategories.find((c) => c.id === categoryId);
  const suggestion = suggestRouting(categoryId, allCategories);
  const unitId = chosenUnit ?? suggestion.unitId;
  const priority = chosenPriority ?? suggestion.priority ?? FALLBACK_PRIORITY;
  const due = previewDueDates(priority, sla.data?.data ?? []);

  const missing = !title.trim()
    ? t.titleRequired
    : !unitId
      ? t.unitRequired
      : priority === "P1" && !interim.trim()
        ? t.interimRequired
        : null;

  const submit = () => {
    setTouched(true);
    if (missing || !unitId) return;
    onSend({
      title: title.trim(),
      unitId,
      priority,
      categoryId,
      interimMeasure: interim.trim() || undefined,
    });
  };
  const duration = (minutes: number) => {
    const { count, unit } = wholeUnits(minutes);
    return t.duration[unit](count);
  };

  return (
    <View style={styles.form}>
      <TextField
        label={t.title}
        value={title}
        onChangeText={setTitle}
        maxLength={TITLE_MAX}
        autoCapitalize="sentences"
        autoCorrect
      />

      <CategoryField
        label={t.category}
        placeholder={t.noCategory}
        value={category ? { id: category.id ?? "", title: category.name ?? "" } : undefined}
        onChange={(choice) => setCategoryId(choice?.id)}
      />

      <UnitField
        units={units.data?.data ?? []}
        loading={units.isPending}
        onRetry={units.isError ? () => void units.refetch() : undefined}
        value={unitId}
        suggested={!chosenUnit && suggestion.unitId !== undefined}
        onChange={setChosenUnit}
      />

      <RadioList<Priority>
        label={t.priority}
        value={priority}
        onChange={setChosenPriority}
        options={PRIORITIES.map((p) => {
          const minutes = sla.data?.data.find((s) => s.priority === p)?.resolutionMinutes;
          return {
            value: p,
            label: `${p} · ${tr.tasks.priority[p]}`,
            detail:
              [
                minutes === undefined ? null : t.resolveIn(duration(minutes)),
                !chosenPriority && suggestion.priority === p ? t.suggested : null,
              ]
                .filter(Boolean)
                .join(" · ") || undefined,
          };
        })}
      />

      <TextField
        label={priority === "P1" ? t.interimRequiredLabel : t.interim}
        hint={t.interimHint}
        placeholder={t.interimPlaceholder}
        value={interim}
        onChangeText={setInterim}
        maxLength={2000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />

      {due ? (
        <Glass style={styles.due}>
          <AppText variant="label">{t.dueTitle}</AppText>
          <AppText color="textMuted">
            {t.responseDue(dateTime(due.response.toISOString()), duration(due.responseMinutes))}
          </AppText>
          <AppText color="textMuted">
            {t.resolutionDue(
              dateTime(due.resolution.toISOString()),
              duration(due.resolutionMinutes),
            )}
          </AppText>
        </Glass>
      ) : null}

      {touched && missing ? <FormAlert message={missing} /> : null}
      <Button label={t.submit} icon="construct" busy={busy} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  due: { gap: spacing.xs, padding: spacing.lg, borderRadius: radius.md },
});
