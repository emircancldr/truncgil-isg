import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = { busy: boolean; onSend: (reason: string) => void };

/** Sends the repair back to the same person, saying what is missing. */
export function ReopenForm({ busy, onSend }: Props) {
  const t = tr.isg.verify.actions;
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <View style={styles.form}>
      <TextField
        label={t.reopenReason}
        hint={t.reopenHint}
        value={reason}
        onChangeText={setReason}
        maxLength={1000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {touched && !reason.trim() ? <FormAlert message={t.reasonRequired} /> : null}
      <Button
        label={t.reopen}
        icon="arrow-undo"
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
