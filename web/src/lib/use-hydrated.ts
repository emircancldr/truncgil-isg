import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and while its HTML is taken over, true from then on. For content the
 * server could not know, such as a query another part of the page may already have answered.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
