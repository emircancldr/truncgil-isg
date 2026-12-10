"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js in production builds (the dev server rebuilds too often for a cache).
 * Set NEXT_PUBLIC_SW_IN_DEV=true to try it with `pnpm dev`.
 */
export function ServiceWorker() {
  useEffect(() => {
    const enabled =
      process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SW_IN_DEV === "true";
    if (!enabled || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => undefined);
  }, []);
  return null;
}
