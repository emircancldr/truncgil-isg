/**
 * Reads the claims of an access token without verifying its signature. That is enough to pick
 * routes and menus (an optimistic check); the API verifies every token it receives.
 */
export type AccessClaims = {
  /** User id. */
  sub: string;
  /** Expiry, seconds since the epoch. */
  exp: number;
  roles: string[];
  perms: string[];
  /** True while the initial password must still be changed. */
  passwordChangeRequired: boolean;
};

function decodeSegment(segment: string): unknown {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

export function decodeClaims(token: string | undefined | null): AccessClaims | null {
  if (!token) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }
  try {
    const payload = decodeSegment(parts[1]) as Record<string, unknown>;
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number") {
      return null;
    }
    return {
      sub: payload.sub,
      exp: payload.exp,
      roles: stringList(payload.roles),
      perms: stringList(payload.perms),
      passwordChangeRequired: payload.pwd_change === true,
    };
  } catch {
    return null;
  }
}

/** Expired, or expiring within `leewaySeconds` (refresh a little early rather than fail). */
export function isExpired(claims: AccessClaims, nowMs = Date.now(), leewaySeconds = 30): boolean {
  return claims.exp * 1000 <= nowMs + leewaySeconds * 1000;
}
