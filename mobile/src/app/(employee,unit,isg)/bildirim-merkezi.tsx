import { router } from "expo-router";

import { NotificationCenter } from "@/features/notifications/notification-center";

export default function NotificationsScreen() {
  return (
    <NotificationCenter
      onOpenReport={(id) => router.navigate({ pathname: "/bildirim/[id]", params: { id } })}
    />
  );
}
