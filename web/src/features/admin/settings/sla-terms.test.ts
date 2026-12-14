import { describe, expect, it } from "vitest";

import { problemOf, toMinutes, typed } from "./sla-terms";

describe("SLA terms", () => {
  it("shows whole units and reads them back", () => {
    expect(typed(2880)).toEqual({ amount: "2", unit: "days" });
    expect(toMinutes({ amount: " 4 ", unit: "hours" })).toBe(240);
  });

  it.each(["", "0", "-1", "1,5", "abc"])("refuses %o as an amount", (amount) => {
    expect(toMinutes({ amount, unit: "hours" })).toBeUndefined();
  });

  it("names what is wrong with a pair of times", () => {
    expect(problemOf(undefined, 60)).toBe("amount");
    expect(problemOf(120, 60)).toBe("order");
    expect(problemOf(31 * 1440, 60 * 1440)).toBe("response");
    expect(problemOf(60, 366 * 1440)).toBe("resolution");
    expect(problemOf(60, 60)).toBeNull();
  });
});
