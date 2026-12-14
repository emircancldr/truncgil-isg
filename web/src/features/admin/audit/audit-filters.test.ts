import { describe, expect, it } from "vitest";

import { readFilters, toSearchParams, writeFilters } from "./audit-filters";
import { changesOf } from "./changes";

const read = (query: string) => readFilters(new URLSearchParams(query));

describe("audit filters", () => {
  it("survive the round trip through the URL", () => {
    const query =
      "islem=USER_UPDATED&tur=USER&kayit=u-1&kisi=0b6f4f43-6a39-4f0e-9d39-2a8f3c1d5e77&baslangic=2026-12-01&bitis=2026-12-14";
    expect(writeFilters(read(query))).toBe(query);
  });

  it("leave out what the API would refuse", () => {
    expect(
      read("islem=DROP&tur=toString&kayit=u-1&kisi=ben&baslangic=dün&bitis=2026-13-40"),
    ).toEqual({});
  });

  it("cover the last day to its end", () => {
    const { from, to } = toSearchParams({ from: "2026-12-14", to: "2026-12-14" });
    expect(Date.parse(to!) - Date.parse(from!)).toBe(24 * 60 * 60_000);
    expect(new Date(from!).getHours()).toBe(0);
  });
});

describe("changesOf", () => {
  it("lists a new record's values without the empty ones", () => {
    const entry = { after: { id: "r1", name: "Amir", permissions: [], version: 0 } };
    expect(changesOf(entry)).toEqual([{ field: "name", before: undefined, after: "Amir" }]);
  });

  it("treats a missing and an empty value as the same", () => {
    const before = { email: null, phone: "1", units: [{ unitId: "a" }] };
    expect(changesOf({ before, after: { phone: "2", units: [{ unitId: "a" }] } })).toEqual([
      { field: "phone", before: "1", after: "2" },
    ]);
  });
});
