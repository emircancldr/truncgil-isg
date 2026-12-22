import { NativeTabs } from "expo-router/native-tabs";

import { useUser } from "@/features/auth/auth-provider";
import { areaOf, canAssign, type Area } from "@/features/auth/stage";
import { badgeText, useUnreadCount } from "@/features/notifications/use-unread";
import { tr } from "@/messages/tr";
import { useColors } from "@/theme/theme";

/** The one tab that differs between the areas; icons are SF Symbols and Material Symbols. */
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
      md: "verified_user",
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
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name={work.name}>
        <NativeTabs.Trigger.Label>{work.title}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={work.sf} md={work.md} />
      </NativeTabs.Trigger>
      {area === "isg" ? (
        <NativeTabs.Trigger name="harita">
          <NativeTabs.Trigger.Label>{tr.tabs.map}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="map.fill" md="map" />
        </NativeTabs.Trigger>
      ) : null}
      <NativeTabs.Trigger name="bildirim-merkezi">
        <NativeTabs.Trigger.Label>{tr.tabs.notifications}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bell.fill" md="notifications" />
        <NativeTabs.Trigger.Badge hidden={!unread}>{unread}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profil">
        <NativeTabs.Trigger.Label>{tr.tabs.profile}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
