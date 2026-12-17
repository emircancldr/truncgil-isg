import type { UserProfile } from "@isg/api-client";

/** The route group whose tabs a user gets. */
export type Area = "employee" | "unit" | "isg";

/** What a signed-in user has to do before the tabs open. */
export type Stage = "password" | "kvkk" | "ready";

/** First login: the given password is changed first, then the privacy notice is accepted. */
export function stageOf(user: UserProfile): Stage {
  if (user.passwordChangeRequired) {
    return "password";
  }
  return user.kvkkConsentRequired ? "kvkk" : "ready";
}

/** Chosen by permission, like the web menu; the API checks permissions again on every call. */
export function areaOf(user: UserProfile): Area {
  const permissions = user.permissions ?? [];
  if (permissions.includes("report.review")) {
    return "isg";
  }
  return permissions.includes("workorder.work") || permissions.includes("workorder.assign")
    ? "unit"
    : "employee";
}

export const canAssign = (user: UserProfile) =>
  user.permissions?.includes("workorder.assign") ?? false;

export const canReport = (user: UserProfile) =>
  user.permissions?.includes("report.create") ?? false;

/** Most telling role first: it is the one shown beside the user's name. */
const ROLE_ORDER = [
  "SYSTEM_ADMIN",
  "OHS_SPECIALIST",
  "UNIT_MANAGER",
  "EXECUTIVE",
  "UNIT_STAFF",
  "EMPLOYEE",
];

export const mainRole = (user: UserProfile) =>
  ROLE_ORDER.find((role) => user.roles?.includes(role)) ?? "EMPLOYEE";
