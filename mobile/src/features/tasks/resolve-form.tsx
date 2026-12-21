import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { TextField } from "@/components/text-field";
import { MediaPicker } from "@/features/report/components/media-picker";
import { useMedia } from "@/features/report/media/use-media";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = {
  busy: boolean;
  onSend: (resolve: { resolutionNote: string; attachmentIds: string[] }) => void;
};

/** Finishes the work with photos taken after the repair and a note on what was done. */
export function ResolveForm({ busy, onSend }: Props) {
  const t = tr.tasks.actions;
  const media = useMedia({ purpose: "EVIDENCE", photosOnly: true });
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const noPhotos = touched && media.items.length === 0;
  const noNote = touched && !note.trim();

  const send = async () => {
    setTouched(true);
    if (!note.trim() || media.items.length === 0) {
      return;
    }
    // Uploads what has not arrived yet; a file that still fails shows its own error.
    const attachmentIds = await media.finish();
    if (attachmentIds) {
      onSend({ resolutionNote: note.trim(), attachmentIds });
    }
  };

  return (
    <View style={styles.form}>
      <View style={styles.field}>
        <AppText variant="label">{t.photos}</AppText>
        <AppText variant="caption" color="textMuted">
          {t.photosHint}
        </AppText>
        <MediaPicker media={media} photosOnly />
        {noPhotos ? <FormAlert message={t.photosRequired} /> : null}
      </View>
      <TextField
        label={t.resolveNote}
        hint={t.resolveNoteHint}
        value={note}
        onChangeText={setNote}
        maxLength={2000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {noNote ? <FormAlert message={t.noteRequired} /> : null}
      <Button
        label={t.resolve}
        icon="checkmark-circle"
        busy={busy || media.busy}
        onPress={() => void send()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  field: { gap: spacing.sm },
});
