import { describe, expect, it } from "vitest";

import { greetingKey } from "./greeting";

describe("greetingKey", () => {
  it("uses the time in Turkey, not the server's", () => {
    expect(greetingKey(new Date("2026-12-10T06:00:00Z"))).toBe("morning"); // 09:00
    expect(greetingKey(new Date("2026-12-10T10:30:00Z"))).toBe("afternoon"); // 13:30
    expect(greetingKey(new Date("2026-12-10T19:00:00Z"))).toBe("evening"); // 22:00
    expect(greetingKey(new Date("2026-12-10T00:30:00Z"))).toBe("evening"); // 03:30
  });
});
