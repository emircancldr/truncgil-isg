"use client";

import { useSyncExternalStore } from "react";

import { periodStart } from "./map-data";

const never = () => () => {};

/**
 * The start of a period that ends today, or null while rendering on the server. Reading the
 * clock during a prerender makes the page unstable, so the date is only taken in the browser
 * and queries that need it wait until it is known.
 */
export function usePeriodStart(days: number): string | null {
  return useSyncExternalStore(
    never,
    () => periodStart(days),
    () => null,
  );
}
