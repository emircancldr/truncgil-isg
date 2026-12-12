"use client";

import { markNotificationRead, useGetMe, type NotificationView } from "@isg/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { GlassToaster, toast } from "@/components/liquid-glass/glass-toast";

import { inboxKeys } from "./keys";
import { notificationHref } from "./targets";
import { useNotificationStream } from "./use-notification-stream";

/**
 * The live side of notifications, mounted once in the signed-in shell: the stream, and a toast
 * for each new notification with a button to the screen it is about.
 */
export function NotificationLive() {
  const t = useTranslations("notifications");
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useGetMe({ query: { staleTime: 5 * 60_000 } });
  const permissions = me.data?.data.permissions;

  const show = useCallback(
    (notification: NotificationView) => {
      const href = notificationHref(notification, permissions ?? []);
      const open = async () => {
        if (notification.id) {
          await markNotificationRead(notification.id).catch(() => undefined);
          inboxKeys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
        }
        if (href) router.push(href);
      };
      toast(notification.title ?? t("fallbackTitle"), {
        description: notification.body,
        action: href ? { label: t("open"), onAction: () => void open() } : undefined,
      });
    },
    [permissions, queryClient, router, t],
  );

  useNotificationStream(show);

  return (
    <GlassToaster
      title={t("toaster.title")}
      labels={{ less: t("toaster.less"), clear: t("toaster.clear") }}
    />
  );
}
