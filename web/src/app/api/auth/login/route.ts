import type { UserProfile } from "@isg/api-client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { KVKK_PATH, PASSWORD_PATH, safeNext } from "@/features/auth/redirect";
import { backendJson } from "@/features/auth/server/backend";
import { writeTokens, type TokenPair } from "@/features/auth/server/cookies";
import { forbidden, isSameOrigin } from "@/features/auth/server/origin";

const LoginBody = z.object({
  login: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(200),
  next: z.string().max(2000).optional(),
});

/**
 * Signs in through the API, keeps the tokens in httpOnly cookies and tells the form where to go:
 * the password screen, the privacy notice, or the page the user came for.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return forbidden();
  }
  const parsed = LoginBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return problem(400, "INVALID_REQUEST", "Login and password are required.");
  }
  const { login, password, next } = parsed.data;
  const result = await backendJson<TokenPair>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ login, password }),
    incoming: request.headers,
  });
  if (!result.ok) {
    return Response.json(result.problem, {
      status: result.status,
      headers: { "Content-Type": "application/problem+json" },
    });
  }
  const tokens = result.data;
  let redirectTo = safeNext(next);
  if (tokens.passwordChangeRequired) {
    // The page the user came for travels on: password screen, then privacy notice, then there.
    redirectTo = `${PASSWORD_PATH}?ilk=1&next=${encodeURIComponent(redirectTo)}`;
  } else {
    const me = await backendJson<UserProfile>("/api/v1/me", { token: tokens.accessToken });
    if (me.ok && me.data.kvkkConsentRequired) {
      redirectTo = `${KVKK_PATH}?next=${encodeURIComponent(redirectTo)}`;
    }
  }
  const response = NextResponse.json({ redirectTo });
  writeTokens(response.cookies, tokens);
  return response;
}

function problem(status: number, code: string, detail: string) {
  return Response.json(
    { status, code, detail },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}
