import { describe, expect, it } from "vitest";

import { decodeClaims, isExpired } from "./token";

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const jwt = (payload: object) => `${encode({ alg: "RS256" })}.${encode(payload)}.signature`;

describe("decodeClaims", () => {
  it("reads roles, permissions and the password flag", () => {
    const claims = decodeClaims(
      jwt({
        sub: "u1",
        exp: 2_000_000_000,
        roles: ["EMPLOYEE"],
        perms: ["report.create"],
        pwd_change: true,
      }),
    );
    expect(claims).toEqual({
      sub: "u1",
      exp: 2_000_000_000,
      roles: ["EMPLOYEE"],
      perms: ["report.create"],
      passwordChangeRequired: true,
    });
  });

  it("handles Turkish text in the payload", () => {
    expect(decodeClaims(jwt({ sub: "ç-ğ-ı-ş", exp: 1 }))?.sub).toBe("ç-ğ-ı-ş");
  });

  it("rejects malformed tokens", () => {
    expect(decodeClaims(undefined)).toBeNull();
    expect(decodeClaims("not-a-jwt")).toBeNull();
    expect(decodeClaims("a.%%%.c")).toBeNull();
    expect(decodeClaims(jwt({ exp: 1 }))).toBeNull();
  });
});

describe("isExpired", () => {
  const claims = { sub: "u", exp: 1_000, roles: [], perms: [], passwordChangeRequired: false };

  it("counts a token about to expire as expired", () => {
    expect(isExpired(claims, 969_000)).toBe(false);
    expect(isExpired(claims, 971_000)).toBe(true);
  });
});
