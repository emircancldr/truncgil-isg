// Server code (proxy and route handlers); never import from a client component.
import { backendJson } from "./backend";
import type { TokenPair } from "./cookies";

/**
 * Exchanges a refresh token once, however many requests ask at the same moment.
 *
 * The API accepts each refresh token a single time and ends the whole session when a used one
 * comes back (reuse detection). A page navigation fires several requests at once (the page,
 * prefetches, BFF calls), all carrying the same expired access token, so each would refresh on
 * its own and the second would sign the user out. Here the first request refreshes and the
 * others share its result; it is kept for a short while for requests that were already on the
 * way with the old cookie. The map lives on globalThis so the proxy and the route handlers share
 * it. With more than one web server behind a load balancer, sticky sessions keep a user's
 * requests on one of them.
 */
type Entry = { result: Promise<TokenPair | null>; expiresAt: number };

const GRACE_MS = 30_000;
const store = globalThis as typeof globalThis & { __isgRefresh?: Map<string, Entry> };
const inflight: Map<string, Entry> = (store.__isgRefresh ??= new Map());

export function refreshOnce(refreshToken: string, incoming?: Headers): Promise<TokenPair | null> {
  const now = Date.now();
  for (const [key, entry] of inflight) {
    if (entry.expiresAt < now) {
      inflight.delete(key);
    }
  }
  const existing = inflight.get(refreshToken);
  if (existing) {
    return existing.result;
  }
  const result = backendJson<TokenPair>("/api/v1/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
    incoming,
  }).then(
    (r) => (r.ok ? r.data : null),
    () => null,
  );
  inflight.set(refreshToken, { result, expiresAt: now + GRACE_MS });
  return result;
}
