import { ApiError } from "@isg/api-client";
import { focusManager, QueryClient } from "@tanstack/react-query";
import { AppState } from "react-native";

import { SessionEndedError } from "@/features/auth/token-manager";

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // A refused request stays refused; only lost connections and server errors are repeated.
        retry: (count, error) =>
          count < 2 &&
          !(error instanceof SessionEndedError) &&
          !(error instanceof ApiError && error.status < 500),
      },
    },
  });

/** Refreshes what is on the screen when the user comes back to the app. */
export function refetchOnReturn() {
  const subscription = AppState.addEventListener("change", (state) =>
    focusManager.setFocused(state === "active"),
  );
  return () => subscription.remove();
}
