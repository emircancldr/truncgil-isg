// Signed-in requests against the API. Each request carries the name it is reported under, so
// addresses with ids or filters count as one endpoint.
import { check } from "k6";
import http from "k6/http";

export const API = `${__ENV.API_ORIGIN || "http://api:8080"}/api/v1`;

const json = { "Content-Type": "application/json" };

/** Signs people in ten at a time; BCrypt would otherwise dominate the first minute. */
export function signIn(logins) {
  const sessions = [];
  for (let i = 0; i < logins.length; i += 10) {
    const chunk = logins.slice(i, i + 10);
    const answers = http.batch(
      chunk.map((login) => ({
        method: "POST",
        url: `${API}/auth/login`,
        body: JSON.stringify({ login, password: __ENV.DEMO_PASSWORD }),
        params: { headers: json, tags: { name: "login" } },
      })),
    );
    answers.forEach((res, n) => {
      if (res.status !== 200) throw new Error(`${chunk[n]} could not sign in: ${res.status}`);
      sessions.push({ login: chunk[n], token: res.json("accessToken") });
    });
  }
  return sessions;
}

function params(session, name, headers) {
  return {
    headers: { Authorization: `Bearer ${session.token}`, ...headers },
    tags: { name },
  };
}

function ok(res, name) {
  check(res, { "answered with 200": (r) => r.status === 200 }, { name });
  return res.status === 200 ? res : null;
}

/** Arrays repeat the parameter (status=A&status=B), as the generated clients do. */
function query(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .flatMap(([key, value]) => [value].flat().map((v) => `${key}=${encodeURIComponent(v)}`))
    .join("&");
}

export function get(session, name, path, values = {}) {
  const search = query(values);
  const res = http.get(`${API}${path}${search ? `?${search}` : ""}`, params(session, name));
  return ok(res, name)?.json() ?? null;
}

/** Requests a screen sends side by side: [name, path, values]. */
export function getAll(session, requests) {
  const answers = http.batch(
    requests.map(([name, path, values = {}]) => {
      const search = query(values);
      return ["GET", `${API}${path}${search ? `?${search}` : ""}`, null, params(session, name)];
    }),
  );
  return answers.map((res, n) => ok(res, requests[n][0])?.json() ?? null);
}

export function post(session, name, path, body, headers = {}) {
  const res = http.post(
    `${API}${path}`,
    body === undefined ? null : JSON.stringify(body),
    params(session, name, { ...json, ...headers }),
  );
  return ok(res, name)?.json() ?? null;
}

/** Puts a file at the signed address, straight into object storage. */
export function upload(ticket, file) {
  const name = "photo: upload to storage";
  return ok(http.put(ticket.uploadUrl, file, { headers: ticket.headers, tags: { name } }), name);
}
