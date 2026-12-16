import { Image, useColorScheme, View } from "react-native";
import { useState } from "react";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { useAuth } from "@/features/auth/auth-provider";
import { useSubmit } from "@/features/auth/use-submit";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import logo from "../../../assets/images/splash-icon.png";
import logoDark from "../../../assets/images/splash-icon-dark.png";

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { submit, pending, error, setError } = useSubmit();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const dark = useColorScheme() === "dark";

  function send() {
    if (!login.trim() || !password) {
      setError(tr.login.required);
      return;
    }
    void submit(() => signIn(login.trim(), password));
  }

  return (
    <Screen centered edges={["top", "bottom"]}>
      <View style={{ gap: spacing.sm }}>
        <Image
          source={dark ? logoDark : logo}
          accessibilityLabel={tr.appName}
          style={{ width: 88, height: 88, marginBottom: spacing.md }}
        />
        <AppText variant="title">{tr.login.title}</AppText>
        <AppText color="textMuted">{tr.login.subtitle}</AppText>
      </View>
      <View style={{ gap: spacing.lg }}>
        <TextField
          label={tr.login.login}
          value={login}
          onChangeText={setLogin}
          autoComplete="username"
          textContentType="username"
          returnKeyType="next"
        />
        <TextField
          label={tr.login.password}
          password
          value={password}
          onChangeText={setPassword}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={send}
        />
        <FormAlert message={error} />
        <Button
          label={pending ? tr.login.submitting : tr.login.submit}
          busy={pending}
          onPress={send}
        />
      </View>
      <AppText variant="caption" color="textMuted" style={{ textAlign: "center" }}>
        {tr.login.help}
      </AppText>
    </Screen>
  );
}
