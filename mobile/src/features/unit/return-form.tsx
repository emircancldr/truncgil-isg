import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = { busy: boolean; onSend: (reason: string) => void };

/** Gives work that is not the unit's job back to OHS, saying why. */
export function ReturnForm({ busy, onSend }: Props) {
  const t = tr.unit.return;
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  return (
    <View style={styles.form}>
      <TextField
        label={t.reason}
        hint={t.hint}
        value={reason}
        onChangeText={setReason}
        maxLength={1000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {touched && !reason.trim() ? <FormAlert message={t.reasonRequired} /> : null}
      <Button
        label={t.submit}
        icon="arrow-undo"
        variant="secondary"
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
