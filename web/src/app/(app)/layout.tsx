import { useTranslations } from "next-intl";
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
  const t = useTranslations("nav");
  return (
    // Clipping, not hiding: glass effects bleed a few pixels past the screen edge on phones,
    // and a clip keeps the sticky top bar working where overflow-hidden would not.
    <div className="relative flex min-h-dvh overflow-x-clip">
      {/* Keyboard users skip the menu with the first Tab (WCAG 2.4.1). */}
      <a
        href="#main"
        className="sr-only z-50 rounded-xl bg-background px-4 py-2 font-medium text-foreground shadow-lg ring-ring focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:ring-2"
      >
        {t("skip")}
      </a>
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
        <main
          id="main"
          tabIndex={-1}
          className="flex-1 px-4 pt-4 pb-10 outline-none sm:px-6 lg:px-8 lg:pt-2"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
