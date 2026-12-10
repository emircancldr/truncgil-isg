import type { UserProfile } from "@isg/api-client";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { KVKK_PATH, LOGIN_PATH, safeNext } from "@/features/auth/redirect";
import { backendJson } from "@/features/auth/server/backend";
import { ACCESS_COOKIE, writeTokens, type TokenPair } from "@/features/auth/server/cookies";
import { forbidden, isSameOrigin } from "@/features/auth/server/origin";

const PasswordBody = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10).max(72),
  next: z.string().max(2000).optional(),
});

/**
 * Changes the password. The API ends every session of the user and returns a new token pair,
 * which replaces the cookies, so this browser stays signed in.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return forbidden();
  }
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ redirectTo: LOGIN_PATH }, { status: 401 });
  }
  const parsed = PasswordBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      {
        status: 400,
        code: "INVALID_REQUEST",
        detail: "The new password needs 10 to 72 characters.",
      },
      { status: 400, headers: { "Content-Type": "application/problem+json" } },
    );
  }
  const { currentPassword, newPassword, next } = parsed.data;
  const result = await backendJson<TokenPair>("/api/v1/auth/password", {
    method: "POST",
    token,
    body: JSON.stringify({ currentPassword, newPassword }),
    incoming: request.headers,
  });
  if (!result.ok) {
    return Response.json(result.problem, {
      status: result.status,
      headers: { "Content-Type": "application/problem+json" },
    });
  }
  let redirectTo = safeNext(next);
  const me = await backendJson<UserProfile>("/api/v1/me", { token: result.data.accessToken });
  if (me.ok && me.data.kvkkConsentRequired) {
    redirectTo = `${KVKK_PATH}?next=${encodeURIComponent(redirectTo)}`;
  }
  const response = NextResponse.json({ redirectTo });
  writeTokens(response.cookies, result.data);
  return response;
}
