import { describe, expect, it } from "vitest";

import { passwordStrength } from "./password-strength";

describe("passwordStrength", () => {
  it("grows with length and variety", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("kisa")).toBe(1);
    expect(passwordStrength("aaaaaaaaaaaa")).toBe(1);
    expect(passwordStrength("sifresifre12")).toBe(1);
    expect(passwordStrength("Şifre-Güçlü1")).toBe(3);
    expect(passwordStrength("Çok-Güçlü-Şifre-2026")).toBe(4);
  });
});
