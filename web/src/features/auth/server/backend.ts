// Server code (proxy and route handlers); never import from a client component.
import { config } from "./config";

/**
 * Calls the Spring API from the web server. Only the client's address and browser travel along,
 * for the API's login rate limit and audit log; cookies and other headers stay here.
 */
export function backendUrl(path: string, search = ""): string {
  return `${config.apiOrigin}${path}${search}`;
}

export function clientHeaders(incoming: Headers): Record<string, string> {
  const headers: Record<string, string> = {};
  const forwardedFor = incoming.get("x-forwarded-for");
  if (forwardedFor) {
    headers["X-Forwarded-For"] = forwardedFor;
  }
  const agent = incoming.get("user-agent");
  if (agent) {
    headers["User-Agent"] = agent;
  }
  return headers;
}

export async function backendJson<T>(
  path: string,
  init: RequestInit & { token?: string; incoming?: Headers } = {},
): Promise<
  { ok: true; status: number; data: T } | { ok: false; status: number; problem: Problem }
> {
  const { token, incoming, headers, ...rest } = init;
  const response = await fetch(backendUrl(path), {
    ...rest,
    redirect: "manual",
    cache: "no-store",
    headers: {
      Accept: "application/json, application/problem+json",
      ...(rest.body ? { "Content-Type": "application/json" } : {}),
      ...(incoming ? clientHeaders(incoming) : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  const text = await response.text();
  const body = text ? safeJson(text) : undefined;
  if (!response.ok) {
    return { ok: false, status: response.status, problem: (body ?? {}) as Problem };
  }
  return { ok: true, status: response.status, data: body as T };
}

export type Problem = { title?: string; detail?: string; code?: string; status?: number };

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
