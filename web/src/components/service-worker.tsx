"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js in production builds (the dev server rebuilds too often for a cache).
 * Set NEXT_PUBLIC_SW_IN_DEV=true to try it with `pnpm dev`.
 * Without it, a worker left by an earlier `next start` on the same origin is removed with its
 * caches: the dev server keeps chunk names across edits, so the worker would serve old code.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }
    const enabled =
      process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SW_IN_DEV === "true";
    if (!enabled) {
      void dropWorkers();
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => undefined);
  }, []);
  return null;
}

async function dropWorkers() {
  const registrations = await navigator.serviceWorker.getRegistrations().catch(() => []);
  if (registrations.length === 0) {
    return;
  }
  await Promise.all(registrations.map((r) => r.unregister()));
  const names = await caches.keys().catch(() => [] as string[]);
  await Promise.all(names.map((name) => caches.delete(name)));
  // The page itself came from the old worker's cache; load it again from the dev server.
  window.location.reload();
}
