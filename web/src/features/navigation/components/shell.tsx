import { redirect } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import { GlassCard } from "@/components/liquid-glass";
import { KVKK_PATH } from "@/features/auth/redirect";
import { CompanyBadge } from "@/features/company/company-badge";
import { getCurrentUser } from "@/features/auth/server/session";

import { menuFor } from "../menu";
import { MobileNav } from "./mobile-nav";
import { NotificationBell } from "./notification-bell";
import { SidebarNav } from "./sidebar-nav";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

/** Desktop sidebar: the logo and the screens this user's permissions open. */
export async function Sidebar() {
  const user = await getCurrentUser();
  if (user.kvkkConsentRequired) {
    redirect(KVKK_PATH);
  }
  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-4 lg:block">
      <GlassCard className="flex h-full flex-col gap-7 overflow-y-auto rounded-[28px] p-4">
        <div className="flex flex-col gap-4 pt-2">
          <Logo size="sm" className="px-2" />
          <CompanyBadge />
        </div>
        <SidebarNav sections={menuFor(user.permissions)} />
      </GlassCard>
    </aside>
  );
}

/** Top bar: the drawer menu on small screens, notifications, theme and the user menu. */
export async function Topbar() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border/50 bg-background/70 px-3 backdrop-blur-xl sm:px-6 lg:border-none lg:bg-transparent lg:backdrop-blur-none">
      <MobileNav sections={menuFor(user.permissions)} />
      <div className="lg:hidden">
        <Logo size="sm" animated={false} />
      </div>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <NotificationBell />
        <ThemeToggle />
        <UserMenu
          user={{ fullName: user.fullName, employeeNo: user.employeeNo, roles: user.roles }}
        />
      </div>
    </header>
  );
}

export function SidebarSkeleton() {
  return (
    <aside className="hidden h-dvh w-72 shrink-0 p-4 lg:block" aria-hidden>
      <div className="flex h-full flex-col gap-7 rounded-[28px] bg-card/60 p-4 ring-1 ring-border/60">
        <div className="px-2 pt-2">
          <Logo size="sm" animated={false} />
        </div>
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-9 animate-pulse rounded-xl bg-foreground/5" />
          ))}
        </div>
      </div>
    </aside>
  );
}

export function TopbarSkeleton() {
  return <div className="h-16" aria-hidden />;
}
