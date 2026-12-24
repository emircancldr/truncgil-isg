import { useUser } from "@/features/auth/auth-provider";
import { areaOf } from "@/features/auth/stage";
import { NotificationCenter } from "@/features/notifications/notification-center";
import { openTarget } from "@/features/notifications/open-target";

export default function NotificationsScreen() {
  const user = useUser();
  return <NotificationCenter area={user ? areaOf(user) : "employee"} onOpen={openTarget} />;
}
