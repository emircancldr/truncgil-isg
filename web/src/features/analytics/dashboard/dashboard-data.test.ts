import { describe, expect, it } from "vitest";

import { intervalFor, rankedRows, splitMinutes, trendRows } from "./dashboard-data";

const names = { other: "Diğer", unnamed: "Belirtilmemiş" };

describe("dashboard data", () => {
  it("picks a point per day, week or month by the period", () => {
    expect(intervalFor(7)).toBe("DAY");
    expect(intervalFor(30)).toBe("DAY");
    expect(intervalFor(90)).toBe("WEEK");
    expect(intervalFor(365)).toBe("MONTH");
  });

  it("splits an average duration into days, hours and minutes", () => {
    expect(splitMinutes(35.4)).toEqual({ days: 0, hours: 0, minutes: 35 });
    expect(splitMinutes(200)).toEqual({ days: 0, hours: 3, minutes: 20 });
    expect(splitMinutes(3125)).toEqual({ days: 2, hours: 4, minutes: 5 });
    expect(splitMinutes(-3)).toEqual({ days: 0, hours: 0, minutes: 0 });
  });

  it("keeps trend points with a start and fills missing counts with zero", () => {
    expect(
      trendRows([{ start: "2026-12-01T21:00:00Z", reported: 3, opened: 2 }, { reported: 9 }]),
    ).toEqual([{ start: "2026-12-01T21:00:00Z", reported: 3, opened: 2, resolved: 0 }]);
  });

  it("ranks slices largest first and folds the tail into one row", () => {
    const slices = Array.from({ length: 10 }, (_, i) => ({
      key: `k${i}`,
      label: `Birim ${i}`,
      count: i + 1,
    }));
    const rows = rankedRows(slices, names, 4);
    expect(rows.map((r) => r.label)).toEqual(["Birim 9", "Birim 8", "Birim 7", "Diğer"]);
    expect(rows[3].count).toBe(1 + 2 + 3 + 4 + 5 + 6 + 7);
  });

  it("names slices without a label and drops empty ones", () => {
    expect(
      rankedRows(
        [
          { key: undefined, label: undefined, count: 2 },
          { key: "x", label: "Boş", count: 0 },
        ],
        names,
      ),
    ).toEqual([{ key: "none-0", label: "Belirtilmemiş", count: 2 }]);
  });
});
