import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = { busy: boolean; onSend: (reason: string) => void };

/** Rejects the report with a reason the reporter will read (UAT-05). */
export function RejectForm({ busy, onSend }: Props) {
  const t = tr.isg.triage.reject;
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <View style={styles.form}>
      <TextField
        label={t.reason}
        hint={t.hint}
        value={reason}
        onChangeText={setReason}
        maxLength={2000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {touched && !reason.trim() ? <FormAlert message={t.required} /> : null}
      <Button
        label={t.submit}
        icon="close-circle"
        busy={busy}
        onPress={() => {
          setTouched(true);
          if (reason.trim()) onSend(reason.trim());
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
