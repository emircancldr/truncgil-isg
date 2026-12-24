import * as Notifications from "expo-notifications";
import { useEffect } from "react";

import { registerPush, saveToken } from "./device";

/**
 * Registers the phone while a person is signed in, and again when the system issues a new token.
 * A phone that cannot receive pushes (permission refused, no Firebase settings, no connection)
 * is tried again at the next start; the notification center works without it.
 */
export function usePushRegistration(userId: string | undefined) {
  useEffect(() => {
    if (!userId) {
      return;
    }
    registerPush().catch(() => undefined);
    const listener = Notifications.addPushTokenListener((token) => {
      saveToken(String(token.data)).catch(() => undefined);
    });
    return () => listener.remove();
  }, [userId]);
}
