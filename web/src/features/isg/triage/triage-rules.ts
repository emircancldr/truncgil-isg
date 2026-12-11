import type { CatalogCategory, SlaTerms } from "@isg/api-client";

export const PRIORITIES = ["P1", "P2", "P3", "P4"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** P3 when nothing suggests otherwise: a hazard without its own routing is not urgent by default. */
export const FALLBACK_PRIORITY: Priority = "P3";

export type Routing = { unitId?: string; priority?: Priority };

/**
 * The unit and priority a category suggests. A sub-category without its own routing inherits
 * its parent's, so "Electric > Open cable" goes where "Electric" goes.
 */
export function suggestRouting(
  categoryId: string | undefined,
  categories: readonly CatalogCategory[],
): Routing {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const routing: Routing = {};
  const seen = new Set<string>();
  let current = categoryId ? byId.get(categoryId) : undefined;
  while (current?.id && !seen.has(current.id)) {
    seen.add(current.id);
    routing.unitId ??= current.defaultUnitId;
    routing.priority ??= current.defaultPriority;
    if (routing.unitId && routing.priority) break;
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return routing;
}

export type DueDates = {
  response: Date;
  resolution: Date;
  responseMinutes: number;
  resolutionMinutes: number;
};

/**
 * The due dates the API will set if the work order is opened now: the SLA clock starts at
 * opening (implementation plan 5.5). The server computes them again; this is the preview.
 */
export function previewDueDates(
  priority: Priority,
  terms: readonly SlaTerms[],
  now: number = Date.now(),
): DueDates | undefined {
  const policy = terms.find((t) => t.priority === priority);
  if (policy?.responseMinutes === undefined || policy.resolutionMinutes === undefined) {
    return undefined;
  }
  return {
    response: new Date(now + policy.responseMinutes * 60_000),
    resolution: new Date(now + policy.resolutionMinutes * 60_000),
    responseMinutes: policy.responseMinutes,
    resolutionMinutes: policy.resolutionMinutes,
  };
}

export const TITLE_MAX = 150;

/** A work order title from the report: its first sentence or line, cut at a word. */
export function defaultTitle(description: string | undefined): string {
  const text =
    (description ?? "")
      .trim()
      .split(/\n|(?<=[.!?])\s/)[0]
      ?.trim() ?? "";
  if (text.length <= TITLE_MAX) return text.replace(/[.!?]$/, "");
  const cut = text.slice(0, TITLE_MAX - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > 60 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
