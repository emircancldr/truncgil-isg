import { Button } from "@/components/button";
import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";

import { useAuth } from "./auth-provider";
import { useSubmit } from "./use-submit";

/** Shown at launch when there is a session but the API does not answer. */
export function UnreachableScreen() {
  const { retry, signOut } = useAuth();
  const { submit, pending } = useSubmit();
  return (
    <Screen centered>
      <AppText variant="title">{tr.unreachable.title}</AppText>
      <AppText color="textMuted">{tr.errors.network}</AppText>
      <Button
        label={pending ? tr.unreachable.retrying : tr.unreachable.retry}
        busy={pending}
        onPress={() => void submit(retry)}
      />
      <Button label={tr.signOut} variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
