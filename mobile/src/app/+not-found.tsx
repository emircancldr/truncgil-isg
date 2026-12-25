import { router } from "expo-router";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";

/** A link to a screen that does not exist, or that this account cannot open. */
export default function NotFoundScreen() {
  return (
    <Screen centered>
      <AppText variant="title">{tr.notFound.title}</AppText>
      <AppText color="textMuted">{tr.notFound.body}</AppText>
      <Button label={tr.notFound.home} onPress={() => router.replace("/")} />
    </Screen>
  );
}
