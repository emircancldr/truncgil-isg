import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { useAuth, useUser } from "@/features/auth/auth-provider";
import { useSubmit } from "@/features/auth/use-submit";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

/** Required at first login; later opened from the profile. */
export default function PasswordScreen() {
  const { changePassword, signOut } = useAuth();
  const first = useUser()?.passwordChangeRequired ?? false;
  const { submit, pending, error, setError } = useSubmit();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");

  function send() {
    const problem =
      next.length < 10
        ? tr.password.tooShort
        : next.length > 72
          ? tr.password.tooLong
          : next !== repeat
            ? tr.password.mismatch
            : null;
    if (problem) {
      setError(problem);
      return;
    }
    void submit(async () => {
      await changePassword(current, next);
      if (!first) {
        router.back();
      }
    });
  }

  return (
    <Screen centered edges={["top", "bottom"]}>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="title">{tr.password.title}</AppText>
        <AppText color="textMuted">
          {first ? tr.password.firstSubtitle : tr.password.subtitle}
        </AppText>
      </View>
      <View style={{ gap: spacing.lg }}>
        <TextField
          label={tr.password.current}
          password
          value={current}
          onChangeText={setCurrent}
          autoComplete="current-password"
          textContentType="password"
        />
        <TextField
          label={tr.password.new}
          hint={tr.password.rules}
          password
          value={next}
          onChangeText={setNext}
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextField
          label={tr.password.repeat}
          password
          value={repeat}
          onChangeText={setRepeat}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={send}
        />
        <FormAlert message={error} />
        <Button
          label={pending ? tr.password.submitting : tr.password.submit}
          busy={pending}
          disabled={!current}
          onPress={send}
        />
        <Button
          label={first ? tr.signOut : tr.password.cancel}
          variant="secondary"
          disabled={pending}
          onPress={() => (first ? void signOut() : router.back())}
        />
      </View>
    </Screen>
  );
}
