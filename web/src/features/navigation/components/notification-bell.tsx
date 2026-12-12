"use client";

import { useGetUnreadNotificationCount } from "@isg/api-client";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

/**
 * Unread notification count through the BFF. The live stream (NotificationLive) reloads it as
 * notifications arrive; the slow poll only covers a stream that is down.
 */
export function NotificationBell() {
  const t = useTranslations("user");
  const { data } = useGetUnreadNotificationCount({ query: { refetchInterval: 5 * 60_000 } });
  const count = data?.data.count ?? 0;
  return (
    <Link
      href="/bildirim-merkezi"
      aria-label={t("unread", { count })}
      className="relative grid size-10 place-items-center rounded-xl text-foreground/80 transition-colors hover:bg-foreground/5"
    >
      <Bell className="size-5" aria-hidden />
      {count > 0 ? (
        <span className="absolute top-1.5 right-1.5 grid h-4 min-w-4 animate-in place-items-center rounded-full bg-primary px-1 text-[0.62rem] leading-none font-bold text-primary-foreground ring-2 ring-background zoom-in">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
