import type { CatalogCategory } from "@isg/api-client";
import { defaultTitle, previewDueDates, suggestRouting, TITLE_MAX } from "@isg/api-client/triage";
import { describe, expect, it } from "vitest";

const categories: CatalogCategory[] = [
  { id: "elec", name: "Elektrik", defaultUnitId: "u-maint", defaultPriority: "P2" },
  { id: "cable", parentId: "elec", name: "Açık kablo", defaultPriority: "P1" },
  { id: "misc", name: "Diğer" },
];

const terms = [
  { priority: "P1" as const, name: "Kritik", responseMinutes: 60, resolutionMinutes: 480 },
  { priority: "P3" as const, name: "Orta", responseMinutes: 1440, resolutionMinutes: 10080 },
];

describe("suggestRouting", () => {
  it("takes the category's own priority and the parent's unit", () => {
    expect(suggestRouting("cable", categories)).toEqual({ unitId: "u-maint", priority: "P1" });
    expect(suggestRouting("elec", categories)).toEqual({ unitId: "u-maint", priority: "P2" });
  });

  it("suggests nothing without a category or routing", () => {
    expect(suggestRouting(undefined, categories)).toEqual({});
    expect(suggestRouting("misc", categories)).toEqual({});
    expect(suggestRouting("gone", categories)).toEqual({});
  });
});

describe("previewDueDates", () => {
  it("counts the SLA from now", () => {
    const now = Date.parse("2026-12-16T09:00:00Z");
    const due = previewDueDates("P1", terms, now);
    expect(due?.response.toISOString()).toBe("2026-12-16T10:00:00.000Z");
    expect(due?.resolution.toISOString()).toBe("2026-12-16T17:00:00.000Z");
  });

  it("has no preview for a priority without a policy", () => {
    expect(previewDueDates("P2", terms)).toBeUndefined();
  });
});

describe("defaultTitle", () => {
  it("uses the first sentence without its full stop", () => {
    expect(defaultTitle("Pano kapağı açık. Kablolar görünüyor.")).toBe("Pano kapağı açık");
    expect(defaultTitle("Forklift hızlı geçti\nYaya yolu")).toBe("Forklift hızlı geçti");
  });

  it("cuts a long sentence at a word", () => {
    const title = defaultTitle("kelime ".repeat(40).trim());
    expect(title.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(title.endsWith("kelime…")).toBe(true);
  });
});
