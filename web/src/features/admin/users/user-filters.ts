import type { SearchUsersParams } from "@isg/api-client";

/** The list's filters live in the URL, so a refresh or a shared link shows the same users. */
export const STATUSES = ["ACTIVE", "LOCKED", "INACTIVE"] as const;
export type UserStatus = (typeof STATUSES)[number];

/** Columns the API can sort by, with their name in the URL. */
const SORTS = {
  fullName: "ad",
  employeeNo: "sicil",
  status: "durum",
  lastLoginAt: "giris",
} as const;
export type UserSort = keyof typeof SORTS;
const SORT_IDS = Object.keys(SORTS) as UserSort[];

export type UserFilters = {
  q?: string;
  status?: UserStatus;
  roleCode?: string;
  unitId?: string;
  sort: UserSort;
  desc: boolean;
  page: number;
};

export const PAGE_SIZE = 20;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLE_CODE = /^[A-Z][A-Z0-9_]*$/;
const matching = (pattern: RegExp, value: string | null) =>
  value && pattern.test(value) ? value : undefined;

export function isUserSort(id: string): id is UserSort {
  return id in SORTS;
}

/** Unknown values fall back to the defaults: every user by name. */
export function readFilters(params: URLSearchParams): UserFilters {
  const page = Number.parseInt(params.get("sayfa") ?? "", 10);
  const sort = params.get("sira") ?? "";
  const desc = sort.startsWith("-");
  const name = desc ? sort.slice(1) : sort;
  const sortId = SORT_IDS.find((id) => SORTS[id] === name);
  return {
    q: params.get("ara")?.trim() || undefined,
    status: STATUSES.find((status) => status === params.get("durum")),
    roleCode: matching(ROLE_CODE, params.get("rol")),
    unitId: matching(UUID, params.get("birim")),
    sort: sortId ?? "fullName",
    desc: sortId ? desc : false,
    page: Number.isFinite(page) && page > 0 ? page - 1 : 0,
  };
}

/** The query string for these filters; defaults are left out so the plain URL stays short. */
export function writeFilters(filters: UserFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("ara", filters.q);
  if (filters.status) params.set("durum", filters.status);
  if (filters.roleCode) params.set("rol", filters.roleCode);
  if (filters.unitId) params.set("birim", filters.unitId);
  if (filters.sort !== "fullName" || filters.desc) {
    params.set("sira", `${filters.desc ? "-" : ""}${SORTS[filters.sort]}`);
  }
  if (filters.page > 0) params.set("sayfa", String(filters.page + 1));
  return params.toString();
}

export function toSearchParams(filters: UserFilters): SearchUsersParams {
  return {
    q: filters.q,
    status: filters.status,
    roleCode: filters.roleCode,
    unitId: filters.unitId,
    sort: [`${filters.sort},${filters.desc ? "desc" : "asc"}`],
    page: filters.page,
    size: PAGE_SIZE,
  };
}
