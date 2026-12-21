import {
  commentOnReport,
  commentOnWorkOrder,
  getGetReportTimelineQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getListReportCommentsQueryKey,
  getListWorkOrderCommentsQueryKey,
} from "@isg/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { TextField } from "@/components/text-field";
import { errorMessage } from "@/features/auth/error-message";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = { subject: "report" | "workOrder"; id: string };

/** Adds a comment to a report or a work order; it appears in the history above. */
export function CommentForm({ subject, id }: Props) {
  const t = tr.activity.comments;
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [touched, setTouched] = useState(false);
  const report = subject === "report";
  const comment = useMutation({
    mutationFn: (text: string) =>
      report ? commentOnReport(id, { body: text }) : commentOnWorkOrder(id, { body: text }),
    onSuccess: async () => {
      setBody("");
      setTouched(false);
      const keys = report
        ? [getGetReportTimelineQueryKey(id), getListReportCommentsQueryKey(id)]
        : [getGetWorkOrderTimelineQueryKey(id), getListWorkOrderCommentsQueryKey(id)];
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
  });
  const missing = touched && !body.trim();

  return (
    <View style={styles.form}>
      <TextField
        label={t.label}
        placeholder={t.placeholder}
        hint={t.hint}
        value={body}
        onChangeText={setBody}
        maxLength={2000}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {missing ? <FormAlert message={t.required} /> : null}
      <FormAlert message={comment.error ? errorMessage(comment.error) : null} />
      <Button
        label={t.send}
        icon="chatbubble"
        variant="secondary"
        busy={comment.isPending}
        onPress={() => {
          setTouched(true);
          if (body.trim()) comment.mutate(body.trim());
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.md } });
