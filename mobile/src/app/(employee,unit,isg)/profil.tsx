import { router } from "expo-router";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListItem } from "@/components/list-item";
import { Screen } from "@/components/screen";
import { useAuth, useUser } from "@/features/auth/auth-provider";
import { mainRole } from "@/features/auth/stage";
import { tr } from "@/messages/tr";

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const user = useUser();
  if (!user) {
    return null;
  }
  const facts = [
    [tr.profile.employeeNo, user.employeeNo],
    [tr.profile.email, user.email],
    [tr.profile.role, tr.roles[mainRole(user)]],
  ].filter(([, value]) => value);
  return (
    <Screen>
      <AppText variant="title">{user.fullName}</AppText>
      <Card>
        {facts.map(([label, value]) => (
          <View key={label} accessible>
            <AppText variant="caption" color="textMuted">
              {label}
            </AppText>
            <AppText>{value}</AppText>
          </View>
        ))}
      </Card>
      <ListItem
        title={tr.profile.changePassword}
        icon="key"
        onPress={() => router.push("/sifre-degistir")}
      />
      <ListItem
        title={tr.profile.about}
        icon="information-circle"
        onPress={() => router.push("/hakkinda")}
      />
      <Button label={tr.signOut} variant="secondary" onPress={() => void signOut()} />
    </Screen>
  );
}
