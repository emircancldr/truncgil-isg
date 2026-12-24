import {
  getGetUnreadNotificationCountQueryKey,
  getListNotificationsQueryKey,
  markNotificationRead,
} from "@isg/api-client";
import { useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { DEFAULT_ACTION_IDENTIFIER } from "expo-notifications";
import { useCallback, useEffect } from "react";

import type { Area } from "@/features/auth/stage";
import { openTarget } from "@/features/notifications/open-target";
import { notificationTarget } from "@/features/notifications/target";

// A push that arrives while the app is open is shown too, not swallowed.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const text = (value: unknown) => (typeof value === "string" ? value : undefined);

/**
 * Opens the report or task of a tapped push, also the tap that started the app, and refreshes
 * the notification center when a push arrives. A tap made while signed out waits for sign-in.
 */
export function usePushOpen(area: Area | null) {
  const queryClient = useQueryClient();
  const response = Notifications.useLastNotificationResponse();

  const refresh = useCallback(() => {
    for (const queryKey of [
      getGetUnreadNotificationCountQueryKey(),
      getListNotificationsQueryKey(),
    ]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }, [queryClient]);

  useEffect(() => {
    if (!area || response?.actionIdentifier !== DEFAULT_ACTION_IDENTIFIER) {
      return;
    }
    const data = response.notification.request.content.data ?? {};
    const target = notificationTarget(
      {
        type: text(data.notificationType) as Parameters<typeof notificationTarget>[0]["type"],
        reportId: text(data.reportId),
        workOrderId: text(data.workOrderId),
      },
      area,
    );
    // Handled once; a later sign-in must not open it again.
    Notifications.clearLastNotificationResponse();
    // Read, as when it is opened from the notification center; the badge follows either way.
    const id = text(data.notificationId);
    void (id ? markNotificationRead(id) : Promise.resolve()).catch(() => undefined).then(refresh);
    if (target) {
      openTarget(target);
    }
  }, [area, response, refresh]);

  useEffect(() => {
    const listener = Notifications.addNotificationReceivedListener(refresh);
    return () => listener.remove();
  }, [refresh]);
}
