import { describe, expect, it } from "vitest";

import { wholeUnits } from "./duration";

describe("wholeUnits", () => {
  it.each([
    [45, 45, "minutes"],
    [90, 90, "minutes"],
    [480, 8, "hours"],
    [1500, 25, "hours"],
    [2880, 2, "days"],
    [0, 0, "minutes"],
  ])("reads %i minutes as %i %s", (minutes, count, unit) => {
    expect(wholeUnits(minutes)).toEqual({ count, unit });
  });
});
