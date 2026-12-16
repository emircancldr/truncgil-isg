/**
 * The fetch function every generated call goes through. Paths in the contract start with
 * `/api/v1`; in the browser they are sent to the web app's BFF (`/api/bff/...`), which adds the
 * access token from its httpOnly cookie. The mobile app calls the API directly. Errors arrive as RFC 9457 problem details from the API.
 */

const API_PREFIX = "/api/v1";

/** Sends a request; the same shape as `fetch`, with an address that is always text. */
export type Transport = (url: string, init: RequestInit) => Promise<Response>;

let baseUrl = "/api/bff";
let transport: Transport = (url, init) => fetch(url, init);

/**
 * Where calls go instead of `/api/v1`: the BFF in the web app (default), or the API itself in the
 * mobile app. The mobile app also passes its own transport, which adds the access token.
 */
export function configureApiClient(options: { baseUrl: string; transport?: Transport }) {
  baseUrl = options.baseUrl.replace(/\/+$/, "");
  if (options.transport) {
    transport = options.transport;
  }
}

/** Problem details the API answers with (`application/problem+json`). */
export type Problem = {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  traceId?: string;
  errors?: Record<string, string>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem;

  constructor(status: number, problem: Problem) {
    super(problem.detail ?? problem.title ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }

  /** The API's machine-readable error code, such as `INVALID_PERIOD`. */
  get code(): string | undefined {
    return this.problem.code;
  }
}

/** Error type of the generated hooks (orval reads this export from the mutator file). */
export type ErrorType<_Error> = ApiError;

export function resolveUrl(path: string): string {
  const rest = path.startsWith(API_PREFIX) ? path.slice(API_PREFIX.length) : path;
  return `${baseUrl}${rest}`;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }
  const type = response.headers.get("content-type") ?? "";
  if (type.includes("json")) {
    return response.json();
  }
  if (type.startsWith("text/")) {
    return response.text();
  }
  return response.blob();
}

/** Orval mutator: returns `{ data, status, headers }` as the generated fetch client expects. */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json, application/problem+json");
  }
  const response = await transport(resolveUrl(url), { ...init, credentials: "same-origin", headers });
  const data = await readBody(response);
  if (!response.ok) {
    const problem = (typeof data === "object" && data !== null ? data : {}) as Problem;
    throw new ApiError(response.status, problem);
  }
  return { data, status: response.status, headers: response.headers } as T;
}
