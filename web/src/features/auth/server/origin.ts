// Server code (route handlers); never import from a client component.

/**
 * Refuses state-changing requests that another site started. SameSite=Lax cookies already stay
 * off cross-site POSTs; this is the second lock. Browsers send Sec-Fetch-Site; older ones are
 * checked by comparing Origin with the Host the request arrived at.
 */
export function isSameOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") {
    return true;
  }
  const site = request.headers.get("sec-fetch-site");
  if (site) {
    return site === "same-origin";
  }
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) {
    return false;
  }
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const forbidden = () =>
  Response.json(
    {
      title: "Forbidden",
      status: 403,
      code: "CROSS_SITE_REQUEST",
      detail: "Cross-site request refused.",
    },
    { status: 403, headers: { "Content-Type": "application/problem+json" } },
  );
