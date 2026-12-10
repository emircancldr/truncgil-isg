import { describe, expect, it } from "vitest";

import { safeNext } from "./redirect";

describe("safeNext", () => {
  it("keeps paths inside the app", () => {
    expect(safeNext("/bildirimlerim?durum=acik#ust")).toBe("/bildirimlerim?durum=acik#ust");
  });

  it.each([
    [null],
    [""],
    ["https://evil.example/"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["javascript:alert(1)"],
    ["/api/bff/me"],
  ])("falls back for %s", (next) => {
    expect(safeNext(next)).toBe("/");
  });
});
