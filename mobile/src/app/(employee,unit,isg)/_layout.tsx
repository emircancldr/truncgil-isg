import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { NativeTabs } from "expo-router/native-tabs";
import type { ComponentProps } from "react";
import { Platform } from "react-native";

import { useUser } from "@/features/auth/auth-provider";
import { areaOf, canAssign, type Area } from "@/features/auth/stage";
import { badgeText, useUnreadCount } from "@/features/notifications/use-unread";
import { tr } from "@/messages/tr";
import { useColors } from "@/theme/theme";

/**
 * SF Symbols on iOS. Android draws Material icons from @expo/vector-icons, because the router's
 * own `md` names need expo-symbols.
 */
function tabIcon<S>(sf: S, material: ComponentProps<typeof MaterialIcons>["name"]) {
  return Platform.OS === "ios"
    ? { sf }
    : { src: <NativeTabs.Trigger.VectorIcon family={MaterialIcons} name={material} /> };
}

/** The one tab that differs between the areas. */
function workTab(area: Area, manager: boolean) {
  const tabs = {
    employee: {
      name: "bildirimlerim",
      title: tr.tabs.myReports,
      sf: "doc.text.fill",
      md: "description",
    },
    unit: {
      name: "isler",
      title: manager ? tr.tabs.unitWork : tr.tabs.myTasks,
      sf: "wrench.and.screwdriver.fill",
      md: "construction",
    },
    isg: {
      name: "degerlendirme",
      title: tr.tabs.review,
      sf: "checkmark.shield.fill",
      md: "verified-user",
    },
  } as const;
  return tabs[area];
}

/**
 * The tabs of the user's area: home, the area's own work, the map for OHS, notifications with
 * the unread count, profile. The folder name makes three
 * route groups that share these files; the root layout opens only the group of the user.
 * The bar is the system's own: Liquid Glass on iOS 26, Material on Android.
 */
export default function AreaTabs() {
  const user = useUser();
  const colors = useColors();
  const unread = badgeText(useUnreadCount());
  if (!user) {
    return null;
  }
  const area = areaOf(user);
  const work = workTab(area, canAssign(user));
  return (
    <NativeTabs
      tintColor={colors.primaryText}
      minimizeBehavior="onScrollDown"
      backgroundColor={colors.card}
      indicatorColor={colors.accent}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{tr.tabs.home}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon {...tabIcon("house.fill", "home")} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name={work.name}>
        <NativeTabs.Trigger.Label>{work.title}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon {...tabIcon(work.sf, work.md)} />
      </NativeTabs.Trigger>
      {area === "isg" ? (
        <NativeTabs.Trigger name="harita">
          <NativeTabs.Trigger.Label>{tr.tabs.map}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon {...tabIcon("map.fill", "map")} />
        </NativeTabs.Trigger>
      ) : null}
      <NativeTabs.Trigger name="bildirim-merkezi">
        <NativeTabs.Trigger.Label>{tr.tabs.notifications}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon {...tabIcon("bell.fill", "notifications")} />
        <NativeTabs.Trigger.Badge hidden={!unread}>{unread}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profil">
        <NativeTabs.Trigger.Label>{tr.tabs.profile}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon {...tabIcon("person.fill", "person")} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
