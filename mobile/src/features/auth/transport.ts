import type { TokenResponse, Transport } from "@isg/api-client";

import { SessionEndedError, type TokenManager } from "./token-manager";

/** No answer came at all, unlike an ApiError. */
export class NetworkError extends Error {}

/** Expo's fetch reports a lost connection with an error type it does not export. */
const request: Transport = async (url, init) => {
  try {
    return await fetch(url, init);
  } catch (error) {
    throw init.signal?.aborted ? error : new NetworkError("No answer", { cause: error });
  }
};

/** Calls that start or end a session carry no access token. */
const PUBLIC_PATHS = ["/auth/login", "/auth/refresh", "/auth/logout"];

/** Adds the access token to each call and repeats it once with a new one after a 401. */
export function createTransport(
  tokens: Pick<TokenManager, "accessToken" | "replace">,
  send: Transport = request,
): Transport {
  const withToken = (url: string, init: RequestInit, token: string) => {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return send(url, { ...init, headers });
  };
  return async (url, init) => {
    if (PUBLIC_PATHS.some((path) => url.endsWith(path))) {
      return send(url, init);
    }
    const token = await tokens.accessToken();
    const response = await withToken(url, init, token);
    return response.status === 401 ? withToken(url, init, await tokens.replace(token)) : response;
  };
}

/** Exchanges a refresh token at the API, telling a refusal apart from a passing failure. */
export function createRefresh(baseUrl: string, send: Transport = request) {
  return async (refreshToken: string): Promise<TokenResponse> => {
    const response = await send(`${baseUrl}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new SessionEndedError();
    }
    if (!response.ok) {
      throw new Error(`Refresh failed with status ${response.status}`);
    }
    return (await response.json()) as TokenResponse;
  };
}
