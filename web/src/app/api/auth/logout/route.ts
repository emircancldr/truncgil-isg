import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { backendJson } from "@/features/auth/server/backend";
import { REFRESH_COOKIE, clearTokens } from "@/features/auth/server/cookies";
import { forbidden, isSameOrigin } from "@/features/auth/server/origin";

/** Ends the session at the API (the refresh token stops working) and drops the cookies. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return forbidden();
  }
  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    // Signed out here even if the API cannot be reached; the token then simply expires.
    await backendJson("/api/v1/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
      incoming: request.headers,
    }).catch(() => undefined);
  }
  const response = new NextResponse(null, { status: 204 });
  clearTokens(response.cookies);
  return response;
}
