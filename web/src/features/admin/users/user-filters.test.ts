import { describe, expect, it } from "vitest";

import { readFilters, toSearchParams, writeFilters } from "./user-filters";

const UNIT = "0b6f4f43-6a39-4f0e-9d39-2a8f3c1d5e77";

describe("user filters", () => {
  it("starts with every user by name", () => {
    const filters = readFilters(new URLSearchParams());
    expect(filters).toEqual({ sort: "fullName", desc: false, page: 0 });
    expect(toSearchParams(filters)).toEqual({ sort: ["fullName,asc"], page: 0, size: 20 });
    expect(writeFilters(filters)).toBe("");
  });

  it("survives a round trip through the URL", () => {
    const url = `ara=ay%C5%9Fe&durum=LOCKED&rol=UNIT_MANAGER&birim=${UNIT}&sira=-giris&sayfa=3`;
    const filters = readFilters(new URLSearchParams(url));
    expect(filters).toEqual({
      q: "ayşe",
      status: "LOCKED",
      roleCode: "UNIT_MANAGER",
      unitId: UNIT,
      sort: "lastLoginAt",
      desc: true,
      page: 2,
    });
    expect(writeFilters(filters)).toBe(url);
    expect(toSearchParams(filters)).toMatchObject({ sort: ["lastLoginAt,desc"], page: 2 });
  });

  it("ignores values it does not know", () => {
    const odd = new URLSearchParams("durum=DELETED&rol=x'y&birim=1&sira=-parola&sayfa=-2&ara=%20");
    expect(readFilters(odd)).toEqual({ sort: "fullName", desc: false, page: 0 });
  });
});
