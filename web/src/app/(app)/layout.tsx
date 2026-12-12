import { Suspense } from "react";

import { Backdrop } from "@/components/brand/backdrop";
import { NotificationLive } from "@/features/notifications/notification-live";
import { QueueSync } from "@/features/report/queue/queue-sync";
import {
  Sidebar,
  SidebarSkeleton,
  Topbar,
  TopbarSkeleton,
} from "@/features/navigation/components/shell";

/**
 * The signed-in shell. The frame renders at once; the user-dependent parts (menu, user menu)
 * stream in behind Suspense, because they read the session cookie. The backdrop stands still
 * here so the glass sidebar stays sharp while people work.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-dvh">
      <Backdrop still />
      <QueueSync />
      <NotificationLive />
      <Suspense fallback={<SidebarSkeleton />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<TopbarSkeleton />}>
          <Topbar />
        </Suspense>
        <main className="flex-1 px-4 pt-4 pb-10 sm:px-6 lg:px-8 lg:pt-2">{children}</main>
      </div>
    </div>
  );
}
