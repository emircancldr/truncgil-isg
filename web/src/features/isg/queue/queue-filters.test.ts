import { describe, expect, it } from "vitest";

import { readFilters, toSearchParams, writeFilters } from "./queue-filters";

const SITE = "0b6f4f43-6a39-4f0e-9d39-2a8f3c1d5e77";

describe("queue filters", () => {
  it("starts with the waiting reports, longest waiting first", () => {
    const filters = readFilters(new URLSearchParams());
    expect(filters).toEqual({ view: "waiting", newestFirst: false, page: 0 });
    expect(toSearchParams(filters)).toMatchObject({
      status: ["SUBMITTED", "UNDER_REVIEW"],
      sort: ["createdAt,asc"],
      page: 0,
      size: 20,
    });
    expect(writeFilters(filters)).toBe("");
  });

  it("survives a round trip through the URL", () => {
    const url = `durum=REJECTED&tur=NEAR_MISS&tesis=${SITE}&ara=kablo&sira=yeni&sayfa=3`;
    const filters = readFilters(new URLSearchParams(url));
    expect(filters).toEqual({
      view: "REJECTED",
      type: "NEAR_MISS",
      siteId: SITE,
      q: "kablo",
      newestFirst: true,
      page: 2,
    });
    expect(writeFilters(filters)).toBe(url);
    expect(toSearchParams(filters)).toMatchObject({
      status: ["REJECTED"],
      sort: ["createdAt,desc"],
    });
  });

  it("lists every status for 'all' and ignores values it does not know", () => {
    expect(toSearchParams(readFilters(new URLSearchParams("durum=all"))).status).toBeUndefined();
    const odd = readFilters(new URLSearchParams("durum=DROP&tur=x&tesis=1&sayfa=-2&ara=%20%20"));
    expect(odd).toEqual({ view: "waiting", newestFirst: false, page: 0 });
  });
});
