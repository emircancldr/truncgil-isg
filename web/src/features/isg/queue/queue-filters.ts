import type { SearchReportsParams } from "@isg/api-client";

/**
 * The queue's filters live in the URL, so a refresh, the back button after opening a report, or
 * a shared link shows the same list. Unknown values fall back to the defaults.
 */
export const VIEWS = [
  "waiting",
  "SUBMITTED",
  "UNDER_REVIEW",
  "CONVERTED",
  "DUPLICATE",
  "REJECTED",
  "CLOSED",
  "all",
] as const;
export type QueueView = (typeof VIEWS)[number];

export const TYPES = ["UNSAFE_CONDITION", "UNSAFE_ACT", "NEAR_MISS", "FAULT"] as const;
type ReportType = (typeof TYPES)[number];

export type QueueFilters = {
  view: QueueView;
  type?: ReportType;
  siteId?: string;
  categoryId?: string;
  q?: string;
  /** Oldest first is the triage order: the longest waiting report on top. */
  newestFirst: boolean;
  page: number;
};

export const PAGE_SIZE = 20;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const one = <T extends string>(list: readonly T[], value: string | null): T | undefined =>
  list.find((item) => item === value);
const uuid = (value: string | null) => (value && UUID.test(value) ? value : undefined);

export function readFilters(params: URLSearchParams): QueueFilters {
  const page = Number.parseInt(params.get("sayfa") ?? "", 10);
  return {
    view: one(VIEWS, params.get("durum")) ?? "waiting",
    type: one(TYPES, params.get("tur")),
    siteId: uuid(params.get("tesis")),
    categoryId: uuid(params.get("kategori")),
    q: params.get("ara")?.trim() || undefined,
    newestFirst: params.get("sira") === "yeni",
    page: Number.isFinite(page) && page > 0 ? page - 1 : 0,
  };
}

/** The query string for these filters; defaults are left out so the plain URL stays short. */
export function writeFilters(filters: QueueFilters): string {
  const params = new URLSearchParams();
  if (filters.view !== "waiting") params.set("durum", filters.view);
  if (filters.type) params.set("tur", filters.type);
  if (filters.siteId) params.set("tesis", filters.siteId);
  if (filters.categoryId) params.set("kategori", filters.categoryId);
  if (filters.q) params.set("ara", filters.q);
  if (filters.newestFirst) params.set("sira", "yeni");
  if (filters.page > 0) params.set("sayfa", String(filters.page + 1));
  return params.toString();
}

export function toSearchParams(filters: QueueFilters): SearchReportsParams {
  const status: SearchReportsParams["status"] =
    filters.view === "waiting"
      ? ["SUBMITTED", "UNDER_REVIEW"]
      : filters.view === "all"
        ? undefined
        : [filters.view];
  return {
    status,
    type: filters.type,
    siteId: filters.siteId,
    categoryId: filters.categoryId,
    q: filters.q,
    sort: [`createdAt,${filters.newestFirst ? "desc" : "asc"}`],
    page: filters.page,
    size: PAGE_SIZE,
  };
}
