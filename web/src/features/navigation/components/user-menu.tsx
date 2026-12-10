"use client";

import { ChevronDown, KeyRound, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";

export type UserMenuUser = { fullName: string; employeeNo: string; roles: string[] };

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((p) => p.charAt(0).toLocaleUpperCase("tr")).join("") || "?";
}

async function signOut() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
  navigator.serviceWorker?.controller?.postMessage("clear-pages");
  // A full load, not a client navigation: it drops every cached query of the signed-out user.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/giris");
}

export function UserMenu({ user }: { user: UserMenuUser }) {
  const t = useTranslations();
  const router = useRouter();
  // Roles arrive sorted, most telling first (session.ts).
  const role = user.roles[0];
  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger className="flex h-11 items-center gap-2.5 rounded-full py-1 pr-3 pl-1">
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-brand-red to-brand-orange text-sm font-bold text-white shadow-sm"
        >
          {initials(user.fullName)}
        </span>
        <span className="hidden min-w-0 flex-col items-start leading-tight sm:flex">
          <span className="max-w-40 truncate text-sm font-semibold">{user.fullName}</span>
          {role ? (
            <span className="text-xs text-muted-foreground">{t(`roles.${role}`)}</span>
          ) : null}
        </span>
        <ChevronDown className="hidden size-4 text-muted-foreground sm:block" aria-hidden />
        <span className="sr-only">{t("user.menu")}</span>
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent align="end" className="min-w-56">
        <div className="px-3 py-2">
          <p className="text-sm font-semibold">{user.fullName}</p>
          <p className="text-xs text-muted-foreground">
            {user.employeeNo}
            {user.roles.length > 0 ? ` · ${user.roles.map((r) => t(`roles.${r}`)).join(", ")}` : ""}
          </p>
        </div>
        <GlassDropdownMenuSeparator />
        <GlassDropdownMenuItem onSelect={() => router.push("/sifre-degistir")}>
          <KeyRound className="size-4" aria-hidden />
          {t("user.changePassword")}
        </GlassDropdownMenuItem>
        <GlassDropdownMenuItem destructive onSelect={() => void signOut()}>
          <LogOut className="size-4" aria-hidden />
          {t("auth.signOut")}
        </GlassDropdownMenuItem>
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}
