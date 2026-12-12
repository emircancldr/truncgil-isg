"use client";

import type { NotificationView } from "@isg/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { changedKeys, inboxKeys } from "./keys";

export const STREAM_URL = "/api/bff/me/notifications/stream";
const FIRST_RETRY_MS = 2_000;
const MAX_RETRY_MS = 60_000;

/**
 * Keeps one live connection to the notification stream (SSE, through the BFF) while the user
 * is signed in. `ready` refreshes the badge; each `notification` reloads what it is about and
 * is handed to `onNotification`. The browser retries a dropped connection by itself, sending
 * the last event id so nothing is missed; a refused one (an error answer) is retried here,
 * waiting longer each time, and the badge is reloaded once it is back.
 */
export function useNotificationStream(onNotification?: (n: NotificationView) => void) {
  const queryClient = useQueryClient();
  const handler = useRef(onNotification);

  useEffect(() => {
    handler.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    if (typeof EventSource === "undefined") {
      return;
    }
    let source: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let wait = FIRST_RETRY_MS;
    let stopped = false;

    const reload = (keys: readonly (readonly unknown[])[]) =>
      keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));

    const connect = () => {
      source = new EventSource(STREAM_URL);
      source.addEventListener("ready", () => {
        wait = FIRST_RETRY_MS;
        reload(inboxKeys);
      });
      source.addEventListener("notification", (event) => {
        let notification: NotificationView;
        try {
          notification = JSON.parse((event as MessageEvent<string>).data) as NotificationView;
        } catch {
          return;
        }
        reload(changedKeys(notification));
        handler.current?.(notification);
      });
      source.onerror = () => {
        if (stopped || source?.readyState !== EventSource.CLOSED) {
          return;
        }
        timer = setTimeout(connect, wait);
        wait = Math.min(wait * 2, MAX_RETRY_MS);
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      source?.close();
    };
  }, [queryClient]);
}
