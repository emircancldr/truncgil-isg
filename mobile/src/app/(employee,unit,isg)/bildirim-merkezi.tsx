import { router } from "expo-router";

import { useUser } from "@/features/auth/auth-provider";
import { areaOf } from "@/features/auth/stage";
import { NotificationCenter } from "@/features/notifications/notification-center";

export default function NotificationsScreen() {
  const user = useUser();
  return (
    <NotificationCenter
      tasks={user !== null && areaOf(user) === "unit"}
      onOpen={({ kind, id }) =>
        router.navigate({
          pathname: kind === "task" ? "/gorev/[id]" : "/bildirim/[id]",
          params: { id },
        })
      }
    />
  );
}
