import type { Metadata } from "next";

import { NotificationCenter } from "@/features/notifications/notification-center";

export const metadata: Metadata = { title: "Bildirim merkezi" };

export default function NotificationCenterPage() {
  return <NotificationCenter />;
}
