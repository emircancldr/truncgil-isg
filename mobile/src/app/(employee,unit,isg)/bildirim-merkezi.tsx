import { router } from "expo-router";

import { useUser } from "@/features/auth/auth-provider";
import { areaOf } from "@/features/auth/stage";
import { NotificationCenter } from "@/features/notifications/notification-center";
import type { Target } from "@/features/notifications/target";

const SCREENS = {
  report: "/bildirim/[id]",
  review: "/inceleme/[id]",
  task: "/gorev/[id]",
  verify: "/dogrulama/[id]",
} as const satisfies Record<Target["kind"], string>;

export default function NotificationsScreen() {
  const user = useUser();
  return (
    <NotificationCenter
      area={user ? areaOf(user) : "employee"}
      onOpen={({ kind, id }) => router.navigate({ pathname: SCREENS[kind], params: { id } })}
    />
  );
}
