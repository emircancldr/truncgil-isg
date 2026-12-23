import { getListMyReportsQueryKey, getSearchReportsQueryKey } from "@isg/api-client";
import NetInfo from "@react-native-community/netinfo";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { onQueued, sendAll } from "./queue";
import { createRetrier } from "./retrier";

// The phone's own word on the connection is enough; do not call a third party to test it.
NetInfo.configure({ reachabilityShouldRun: () => false });

/**
 * Sends the person's waiting reports while they are signed in: at start, when the connection
 * returns, when the app comes to the front, and at growing intervals while the API is silent.
 */
export function useQueueSync(userId: string | undefined): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) {
      return;
    }
    const retrier = createRetrier(async () => {
      const outcomes = await sendAll(userId);
      if (outcomes.some((o) => o.status === "sent")) {
        void queryClient.invalidateQueries({ queryKey: getListMyReportsQueryKey() });
        void queryClient.invalidateQueries({ queryKey: getSearchReportsQueryKey() });
      }
      return outcomes;
    });

    let connected: boolean | undefined;
    const stopNetwork = NetInfo.addEventListener((state) => {
      const before = connected;
      connected = state.isConnected !== false;
      if (connected && before === false) {
        retrier.now();
      }
    });
    const app = AppState.addEventListener("change", (status) => {
      if (status === "active") {
        retrier.now();
      }
    });
    const stopQueued = onQueued(retrier.soon);
    retrier.now();

    return () => {
      retrier.stop();
      stopNetwork();
      app.remove();
      stopQueued();
    };
  }, [userId, queryClient]);
}
