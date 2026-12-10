import { NextResponse, type NextRequest } from "next/server";

import { FORBIDDEN_PATH, LOGIN_PATH, PASSWORD_PATH } from "@/features/auth/redirect";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearTokens,
  writeTokens,
} from "@/features/auth/server/cookies";
import { refreshOnce } from "@/features/auth/server/refresh";
import { decodeClaims, isExpired, type AccessClaims } from "@/features/auth/token";
import { mayVisit } from "@/features/navigation/menu";

/**
 * Runs before every page (implementation plan, section 11.2):
 * 1. refreshes an expired access cookie with the refresh cookie, once per refresh token;
 * 2. sends signed-out visitors to the login page, and signed-in ones away from it;
 * 3. holds users who must change their initial password on that screen;
 * 4. answers screens outside the user's permissions with the "no access" page.
 * These are optimistic checks for routing; the API authorizes every call itself.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let claims = validClaims(request.cookies.get(ACCESS_COOKIE)?.value);
  let refreshed: Awaited<ReturnType<typeof refreshOnce>> | undefined;

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!claims && refreshToken) {
    refreshed = await refreshOnce(refreshToken, request.headers);
    claims = refreshed ? validClaims(refreshed.accessToken) : null;
  }

  const finish = (response: NextResponse) => {
    if (refreshed) {
      writeTokens(response.cookies, refreshed);
    } else if (refreshed === null) {
      clearTokens(response.cookies);
    }
    return response;
  };
  const redirectTo = (path: string) => finish(NextResponse.redirect(new URL(path, request.url)));

  if (pathname === LOGIN_PATH) {
    return claims ? redirectTo("/") : finish(NextResponse.next());
  }
  if (!claims) {
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return redirectTo(`${LOGIN_PATH}${next}`);
  }
  if (claims.passwordChangeRequired && pathname !== PASSWORD_PATH) {
    return redirectTo(`${PASSWORD_PATH}?ilk=1&next=${encodeURIComponent(pathname + search)}`);
  }
  if (!mayVisit(pathname, claims.perms)) {
    // Shows the "no access" page at the same URL. The shell is prerendered and streamed, so the
    // status stays 200; the data behind the screen is refused by the API with 403 anyway.
    return finish(NextResponse.rewrite(new URL(FORBIDDEN_PATH, request.url)));
  }
  if (refreshed) {
    // Let this very request render with the new token: pass it on in the request's cookies.
    request.cookies.set(ACCESS_COOKIE, refreshed.accessToken);
    request.cookies.set(REFRESH_COOKIE, refreshed.refreshToken);
    return finish(NextResponse.next({ request: { headers: request.headers } }));
  }
  return NextResponse.next();
}

function validClaims(token: string | undefined): AccessClaims | null {
  const claims = decodeClaims(token);
  return claims && !isExpired(claims) ? claims : null;
}

export const config = {
  matcher: [
    // Pages only: not the API routes, Next's own files or static assets.
    "/((?!api/|_next/static|_next/image|favicon.ico|icon|icons/|maplibre/|apple-icon|manifest|sw.js|brand/|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)",
  ],
};
