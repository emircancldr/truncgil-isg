import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { backendUrl, clientHeaders } from "@/features/auth/server/backend";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearTokens,
  writeTokens,
  type TokenPair,
} from "@/features/auth/server/cookies";
import { forbidden, isSameOrigin } from "@/features/auth/server/origin";
import { refreshOnce } from "@/features/auth/server/refresh";

/**
 * Backend for frontend: the browser calls `/api/bff/<path>`, this forwards it to the API's
 * `/api/v1/<path>` with the access token from the httpOnly cookie, and streams the answer back
 * (JSON, files and the notification stream alike). A refused token is refreshed once and the
 * call repeated. The destination is always the configured API, never taken from the request.
 */
const REQUEST_HEADERS = [
  "accept",
  "content-type",
  "if-match",
  "if-none-match",
  "idempotency-key",
  "last-event-id",
  "accept-language",
];
// No content-length: fetch hands over the body decompressed, so the upstream length can be wrong.
const RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "etag",
  "cache-control",
  "location",
  "retry-after",
  "x-total-count",
];

async function forward(request: Request, ctx: RouteContext<"/api/bff/[...path]">) {
  if (!isSameOrigin(request)) {
    return forbidden();
  }
  const { path } = await ctx.params;
  if (path.some((segment) => segment === "." || segment === ".." || segment.includes("/"))) {
    return new Response(null, { status: 404 });
  }
  const url = backendUrl(
    `/api/v1/${path.map(encodeURIComponent).join("/")}`,
    new URL(request.url).search,
  );
  const body =
    request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();

  const store = await cookies();
  let token = store.get(ACCESS_COOKIE)?.value;
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  let refreshed: TokenPair | null | undefined;

  const call = (accessToken: string | undefined) => {
    const headers = new Headers(clientHeaders(request.headers));
    for (const name of REQUEST_HEADERS) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    return fetch(url, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
      signal: request.signal,
    });
  };

  if (!token && refreshToken) {
    refreshed = await refreshOnce(refreshToken, request.headers);
    token = refreshed?.accessToken;
  }
  let upstream = await call(token);
  if (upstream.status === 401 && refreshToken && refreshed === undefined) {
    refreshed = await refreshOnce(refreshToken, request.headers);
    if (refreshed) {
      upstream = await call(refreshed.accessToken);
    }
  }

  const headers = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (headers.get("content-type")?.startsWith("text/event-stream")) {
    headers.set("Cache-Control", "no-cache, no-transform");
    headers.set("X-Accel-Buffering", "no");
  }
  const response = new NextResponse(upstream.body, { status: upstream.status, headers });
  if (refreshed) {
    writeTokens(response.cookies, refreshed);
  } else if (refreshed === null) {
    clearTokens(response.cookies);
  }
  return response;
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
