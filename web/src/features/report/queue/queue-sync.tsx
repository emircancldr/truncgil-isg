"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { processQueue } from "./sync";

/**
 * Sends queued reports when the app opens, when the connection comes back and when the tab
 * becomes visible again (UAT-10). Mounted once in the signed-in shell.
 */
export function QueueSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const run = () => {
      if (!navigator.onLine) {
        return;
      }
      void processQueue()
        .then((outcomes) => {
          if (outcomes.some((o) => o.status === "sent")) {
            void queryClient.invalidateQueries({ queryKey: ["/api/v1/me/reports"] });
          }
        })
        .catch(() => undefined);
    };
    const onVisible = () => document.visibilityState === "visible" && run();
    run();
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [queryClient]);
  return null;
}
