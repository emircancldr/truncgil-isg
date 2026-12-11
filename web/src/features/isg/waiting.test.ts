import { describe, expect, it } from "vitest";

import { waitingLevel, waitingParts } from "./waiting";

const now = Date.parse("2026-12-16T12:00:00Z");
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

describe("waiting time", () => {
  it("marks reports that wait half a day and a full day", () => {
    expect(waitingLevel(ago(239), now)).toBe("fresh");
    expect(waitingLevel(ago(240), now)).toBe("aging");
    expect(waitingLevel(ago(24 * 60), now)).toBe("late");
  });

  it("speaks in the largest whole unit", () => {
    expect(waitingParts(ago(42), now)).toEqual({ value: 42, unit: "minute" });
    expect(waitingParts(ago(150), now)).toEqual({ value: 2, unit: "hour" });
    expect(waitingParts(ago(3 * 24 * 60 + 5), now)).toEqual({ value: 3, unit: "day" });
    expect(waitingParts(ago(-5), now)).toEqual({ value: 0, unit: "minute" });
  });
});
