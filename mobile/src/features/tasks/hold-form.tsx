import { HoldReason } from "@isg/api-client";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { RadioList } from "@/components/radio-list";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

const REASONS = Object.values(HoldReason);

type Props = {
  busy: boolean;
  onSend: (hold: { reason: HoldReason; note?: string }) => void;
};

/** Puts the work on hold with a reason; "Diğer" needs a note that says what is awaited. */
export function HoldForm({ busy, onSend }: Props) {
  const t = tr.tasks.actions;
  const [reason, setReason] = useState<HoldReason>("MATERIAL");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const missing = touched && reason === "OTHER" && !note.trim();

  const send = () => {
    setTouched(true);
    if (reason !== "OTHER" || note.trim()) {
      onSend({ reason, note: note.trim() || undefined });
    }
  };

  return (
    <View style={styles.form}>
      <RadioList<HoldReason>
        label={t.holdReason}
        value={reason}
        onChange={setReason}
        options={REASONS.map((value) => ({ value, label: tr.tasks.holdReasons[value] ?? value }))}
      />
      <TextField
        label={t.holdNote}
        hint={t.holdNoteHint}
        value={note}
        onChangeText={setNote}
        maxLength={1000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {missing ? <FormAlert message={t.holdNoteRequired} /> : null}
      <Button label={t.hold} icon="pause" busy={busy} onPress={send} />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
