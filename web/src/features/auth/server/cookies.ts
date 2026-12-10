// Server code (proxy and route handlers); never import from a client component.
import { config } from "./config";

/**
 * The tokens live only in httpOnly cookies (implementation plan, section 11.2): page scripts
 * never see them. SameSite=Lax keeps them off cross-site POSTs; the BFF also checks the origin.
 */
export const ACCESS_COOKIE = "isg_at";
export const REFRESH_COOKIE = "isg_rt";

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  /** Seconds. */
  expiresIn: number;
  /** Seconds. */
  refreshExpiresIn: number;
  passwordChangeRequired?: boolean;
};

type CookieOptions = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
};

/** Anything with `cookies.set` (NextResponse) or `set` (the `cookies()` store). */
type CookieWriter = { set(name: string, value: string, options: CookieOptions): unknown };

const options = (maxAge: number): CookieOptions => ({
  httpOnly: true,
  secure: config.secureCookies,
  sameSite: "lax",
  path: "/",
  maxAge,
});

export function writeTokens(cookies: CookieWriter, tokens: TokenPair) {
  // The access cookie ends a little before the token, so it is refreshed before it is refused.
  cookies.set(ACCESS_COOKIE, tokens.accessToken, options(Math.max(tokens.expiresIn - 30, 30)));
  cookies.set(REFRESH_COOKIE, tokens.refreshToken, options(tokens.refreshExpiresIn));
}

export function clearTokens(cookies: CookieWriter) {
  cookies.set(ACCESS_COOKIE, "", options(0));
  cookies.set(REFRESH_COOKIE, "", options(0));
}
