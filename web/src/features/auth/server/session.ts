import "server-only";

import type { UserProfile } from "@isg/api-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { LOGIN_PATH } from "../redirect";
import { backendJson } from "./backend";
import { ACCESS_COOKIE } from "./cookies";

/** Most telling role first: it is the one shown beside the user's name. */
const ROLE_ORDER = [
  "SYSTEM_ADMIN",
  "OHS_SPECIALIST",
  "UNIT_MANAGER",
  "EXECUTIVE",
  "UNIT_STAFF",
  "EMPLOYEE",
];
const byRole = (a: string, b: string) =>
  (ROLE_ORDER.indexOf(a) + 1 || 99) - (ROLE_ORDER.indexOf(b) + 1 || 99);

/** What the screens need to know about the signed-in user. */
export type CurrentUser = {
  id: string;
  fullName: string;
  employeeNo: string;
  email?: string;
  jobTitle?: string;
  roles: string[];
  permissions: string[];
  units: { unitId: string; unitName: string; memberRole: string }[];
  kvkkConsentRequired: boolean;
  passwordChangeRequired: boolean;
};

/**
 * The signed-in user, read once per request. proxy.ts has already refreshed the access cookie,
 * so a missing or refused token means the session is over. With Cache Components this reads the
 * request, so render it behind a <Suspense> boundary.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) {
    redirect(LOGIN_PATH);
  }
  const result = await backendJson<UserProfile>("/api/v1/me", { token });
  if (!result.ok) {
    redirect(LOGIN_PATH);
  }
  const p = result.data;
  return {
    id: p.id ?? "",
    fullName: p.fullName ?? "",
    employeeNo: p.employeeNo ?? "",
    email: p.email,
    jobTitle: p.jobTitle,
    roles: [...(p.roles ?? [])].sort(byRole),
    permissions: p.permissions ?? [],
    units: (p.units ?? []).map((u) => ({
      unitId: u.unitId ?? "",
      unitName: u.unitName ?? "",
      memberRole: u.memberRole ?? "",
    })),
    kvkkConsentRequired: p.kvkkConsentRequired ?? false,
    passwordChangeRequired: p.passwordChangeRequired ?? false,
  };
});
