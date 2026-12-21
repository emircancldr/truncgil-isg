import type { Team } from "@isg/api-client";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { RadioList } from "@/components/radio-list";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

type Props = {
  team: { data?: Team; loading: boolean; failed: boolean };
  /** Who holds the work now; they cannot be chosen again. */
  holder?: string;
  label: string;
  busy: boolean;
  onSend: (assigneeId: string) => void;
};

/** Hands the work to a member of the unit, showing how much each one already carries. */
export function AssignForm({ team, holder, label, busy, onSend }: Props) {
  const t = tr.unit.assign;
  const [choice, setChoice] = useState("");
  const [touched, setTouched] = useState(false);
  const members = team.data?.members ?? [];

  if (team.failed) {
    return <FormAlert message={t.teamError} />;
  }
  if (team.loading) {
    return <AppText color="textMuted">{t.teamLoading}</AppText>;
  }
  if (members.length === 0) {
    return <AppText color="textMuted">{t.noMembers}</AppText>;
  }
  return (
    <View style={styles.form}>
      <RadioList
        label={t.members}
        value={choice}
        onChange={setChoice}
        options={members.map((member) => {
          const id = member.userId ?? "";
          const holds = id === holder;
          return {
            value: id,
            label: member.fullName ?? id,
            detail: [holds ? t.current : member.title, t.active(member.activeWorkOrders ?? 0)]
              .filter(Boolean)
              .join(" · "),
            disabled: holds,
          };
        })}
      />
      {touched && !choice ? <FormAlert message={t.choose} /> : null}
      <Button
        label={label}
        icon="person-add"
        busy={busy}
        onPress={() => {
          setTouched(true);
          if (choice) onSend(choice);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
