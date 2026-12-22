import { useSearchWorkOrders } from "@isg/api-client";
import { LINKABLE_STATUSES } from "@isg/api-client/workorder";
import { keepPreviousData } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { RadioList } from "@/components/radio-list";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = { busy: boolean; onSend: (workOrderId: string) => void };

/** Joins the report to an open work order for the same hazard, as a duplicate. */
export function LinkForm({ busy, onSend }: Props) {
  const t = tr.isg.triage.link;
  const [text, setText] = useState("");
  const q = useDeferredValue(text.trim());
  const [chosen, setChosen] = useState("");
  const [touched, setTouched] = useState(false);
  const found = useSearchWorkOrders(
    { q: q || undefined, status: LINKABLE_STATUSES, size: 8 },
    { query: { placeholderData: keepPreviousData } },
  );
  const orders = found.data?.data.content ?? [];
  // A choice the search no longer shows must not be sent unseen.
  const picked = orders.some((order) => order.id === chosen) ? chosen : "";

  return (
    <View style={styles.form}>
      <TextField label={t.search} hint={t.searchHint} value={text} onChangeText={setText} />
      {found.isError ? (
        <FormAlert message={t.error} />
      ) : found.isPending ? (
        <AppText color="textMuted">{t.loading}</AppText>
      ) : orders.length === 0 ? (
        <AppText color="textMuted">{t.none}</AppText>
      ) : (
        <RadioList
          label={t.choose}
          value={picked}
          onChange={setChosen}
          options={orders.map((order) => ({
            value: order.id ?? "",
            label: order.title ?? order.woNo ?? "",
            detail: [
              order.woNo,
              tr.tasks.priority[order.priority ?? ""],
              tr.workOrderStatus[order.status ?? ""],
            ]
              .filter(Boolean)
              .join(" · "),
          }))}
        />
      )}
      <AppText variant="caption" color="textMuted">
        {t.hint}
      </AppText>
      {touched && !picked ? <FormAlert message={t.required} /> : null}
      <Button
        label={t.submit}
        icon="link"
        busy={busy}
        onPress={() => {
          setTouched(true);
          if (picked) onSend(picked);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
