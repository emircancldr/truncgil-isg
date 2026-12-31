// Load test of the API with the people of a large plant. Started by infra/load/load.sh run;
// LOAD_VUS (200) people work at the same time for LOAD_DURATION (3m) after a warm-up.
import exec from "k6/execution";
import { API, get, signIn } from "./api.js";
import * as journeys from "./journeys.js";
import { LIMITS } from "./limits.js";
import { report } from "./summary.js";

const users = Number(__ENV.LOAD_VUS || 200);
const duration = __ENV.LOAD_DURATION || "3m";

const number = (n) => `yuk${String(n).padStart(4, "0")}`;
const range = (from, count) => Array.from({ length: count }, (_, i) => number(from + i));

/** Share of the users per role, and the accounts seed.sql made for it. */
const ROLES = {
  employee: { share: 0.62, logins: range(105, 120) },
  reporter: { share: 0.1, logins: range(230, 30) },
  technician: { share: 0.14, logins: range(1, 40) },
  manager: { share: 0.05, logins: range(91, 9) },
  specialist: { share: 0.06, logins: ["isg1", "isg2", "isg3", number(100), number(101)] },
  executive: { share: 0.03, logins: ["yonetim1", "yonetim2", ...range(102, 3)] },
};
const vus = (role) => Math.max(1, Math.round(users * ROLES[role].share));

export const options = {
  scenarios: Object.fromEntries(
    Object.keys(ROLES).map((role) => [
      role,
      {
        executor: "ramping-vus",
        exec: "visit",
        startVUs: 0,
        stages: [
          { duration: __ENV.LOAD_WARM_UP || "30s", target: vus(role) },
          { duration, target: vus(role) },
          { duration: "5s", target: 0 },
        ],
        gracefulRampDown: "20s",
      },
    ]),
  ),
  // A threshold per endpoint makes k6 report it on its own; only failures end the run red.
  thresholds: Object.fromEntries([
    ["http_req_failed", ["rate<0.01"]],
    ...Object.keys(LIMITS).flatMap((name) => [
      [`http_req_duration{name:${name}}`, ["max>=0"]],
      [`http_req_failed{name:${name}}`, ["rate>=0"]],
      [`http_reqs{name:${name}}`, ["count>=0"]],
    ]),
  ]),
  summaryTrendStats: ["avg", "med", "p(95)", "p(99)", "max"],
  setupTimeout: "3m",
};

export function setup() {
  const sessions = {};
  for (const role of Object.keys(ROLES)) {
    sessions[role] = signIn(ROLES[role].logins.slice(0, vus(role)));
  }
  // New reports land where an existing one is, inside the site.
  const expert = sessions.specialist[0];
  const newest = get(expert, "setup", "/reports", { size: 1 }).content[0];
  const { position, siteId, locationId, categoryId } = get(
    expert,
    "setup",
    `/reports/${newest.id}`,
  );
  if (!position) throw new Error(`No position on ${API}/reports/${newest.id}`);
  return { sessions, place: { position, siteId, locationId, categoryId } };
}

export function visit({ sessions, place }) {
  const role = exec.scenario.name;
  const own = sessions[role];
  journeys[role]({ session: own[exec.vu.idInInstance % own.length], place });
}

export function handleSummary(data) {
  return report(data, users, duration);
}
