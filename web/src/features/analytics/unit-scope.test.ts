import { describe, expect, it } from "vitest";

import { managedUnits } from "./unit-scope";

describe("managedUnits", () => {
  it("keeps the units the member manages, by name", () => {
    expect(
      managedUnits([
        { unitId: "u2", unitName: "Yangın ve Acil Durum", memberRole: "MANAGER" },
        { unitId: "u3", unitName: "Bilgi İşlem", memberRole: "STAFF" },
        { unitId: "u1", unitName: "Elektrik Bakım", memberRole: "MANAGER" },
        { unitName: "Kayıtsız", memberRole: "MANAGER" },
      ]),
    ).toEqual([
      { id: "u1", name: "Elektrik Bakım" },
      { id: "u2", name: "Yangın ve Acil Durum" },
    ]);
  });

  it("is empty without memberships", () => {
    expect(managedUnits(undefined)).toEqual([]);
    expect(managedUnits([])).toEqual([]);
  });
});
