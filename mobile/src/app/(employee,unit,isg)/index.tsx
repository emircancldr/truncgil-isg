import { router } from "expo-router";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ListItem } from "@/components/list-item";
import { Screen } from "@/components/screen";
import { useUser } from "@/features/auth/auth-provider";
import { areaOf, canAssign, canReport, mainRole } from "@/features/auth/stage";
import { PendingReports } from "@/features/report/queue/pending-reports";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

function greeting(hour: number) {
  return hour < 12 ? tr.home.morning : hour < 18 ? tr.home.afternoon : tr.home.evening;
}

export default function HomeScreen() {
  const user = useUser();
  if (!user) {
    return null;
  }
  const shortcut = {
    employee: {
      title: tr.tabs.myReports,
      icon: "document-text",
      href: "/(employee)/bildirimlerim",
    },
    unit: {
      title: canAssign(user) ? tr.tabs.unitWork : tr.tabs.myTasks,
      icon: "construct",
      href: "/(unit)/isler",
    },
    isg: { title: tr.tabs.review, icon: "shield-checkmark", href: "/(isg)/degerlendirme" },
  } as const;
  const { title, icon, href } = shortcut[areaOf(user)];
  return (
    <Screen>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title">{`${greeting(new Date().getHours())}, ${user.fullName}`}</AppText>
        <AppText color="textMuted">{tr.roles[mainRole(user)]}</AppText>
      </View>
      {canReport(user) ? (
        <View style={{ gap: spacing.md }}>
          <Button
            label={tr.report.title}
            icon="add-circle"
            onPress={() => router.navigate("/yeni-bildirim")}
          />
          <Button
            label={tr.report.qr.shortcut}
            icon="qr-code"
            variant="secondary"
            onPress={() => router.navigate({ pathname: "/yeni-bildirim", params: { tara: "1" } })}
          />
        </View>
      ) : null}
      <PendingReports />
      <View style={{ gap: spacing.md }}>
        <AppText variant="heading">{tr.home.shortcuts}</AppText>
        <ListItem title={title} icon={icon} onPress={() => router.navigate(href)} />
      </View>
      <Card>
        <AppText variant="heading">{tr.home.units}</AppText>
        {user.units?.length ? (
          user.units.map((unit) => <AppText key={unit.unitId}>{unit.unitName}</AppText>)
        ) : (
          <AppText color="textMuted">{tr.home.noUnits}</AppText>
        )}
      </Card>
    </Screen>
  );
}
