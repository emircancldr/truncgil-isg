import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";

import { useUser } from "@/features/auth/auth-provider";
import { areaOf, canAssign, type Area } from "@/features/auth/stage";
import { tr } from "@/messages/tr";
import { useColors } from "@/theme/theme";

type IconColor = ComponentProps<typeof Ionicons>["color"];

const icon = (name: keyof typeof Ionicons.glyphMap) =>
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={color as IconColor} size={size} />;
  };

/** The one tab that differs between the areas. */
function workTab(area: Area, manager: boolean) {
  const tabs = {
    employee: { name: "bildirimlerim", title: tr.tabs.myReports, icon: "document-text" },
    unit: {
      name: "isler",
      title: manager ? tr.tabs.unitWork : tr.tabs.myTasks,
      icon: "construct",
    },
    isg: { name: "degerlendirme", title: tr.tabs.review, icon: "shield-checkmark" },
  } as const;
  return tabs[area];
}

/**
 * The tabs of the user's area: home, the area's own work, profile. The folder name makes three
 * route groups that share these files; the root layout opens only the group of the user.
 */
export default function AreaTabs() {
  const user = useUser();
  const colors = useColors();
  if (!user) {
    return null;
  }
  const work = workTab(areaOf(user), canAssign(user));
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr.tabs.home, tabBarIcon: icon("home") }} />
      <Tabs.Screen name={work.name} options={{ title: work.title, tabBarIcon: icon(work.icon) }} />
      <Tabs.Screen name="profil" options={{ title: tr.tabs.profile, tabBarIcon: icon("person") }} />
    </Tabs>
  );
}
