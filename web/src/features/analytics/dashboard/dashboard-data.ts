import type { GetDashboardTrendsInterval, Slice, TrendPoint } from "@isg/api-client";

/** Periods offered on the dashboard, in days back from today's midnight. */
export const DASHBOARD_PERIODS = [7, 30, 90, 365] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

/** A point per day for a week or a month, per week for a quarter, per month for a year. */
export function intervalFor(days: DashboardPeriod): GetDashboardTrendsInterval {
  if (days <= 30) {
    return "DAY";
  }
  return days <= 90 ? "WEEK" : "MONTH";
}

/** Whole days, hours and minutes of an average duration, for "2 gün 4 sa" or "35 dk". */
export function splitMinutes(total: number): { days: number; hours: number; minutes: number } {
  const rounded = Math.max(0, Math.round(total));
  return {
    days: Math.floor(rounded / 1440),
    hours: Math.floor((rounded % 1440) / 60),
    minutes: rounded % 60,
  };
}

export type TrendRow = {
  start: string;
  reported: number;
  opened: number;
  resolved: number;
};

export function trendRows(points: readonly TrendPoint[] | undefined): TrendRow[] {
  return (points ?? [])
    .filter((p): p is TrendPoint & { start: string } => !!p.start)
    .map((p) => ({
      start: p.start,
      reported: p.reported ?? 0,
      opened: p.opened ?? 0,
      resolved: p.resolved ?? 0,
    }));
}

export type BarRow = { key: string; label: string; count: number };

/** The `max - 1` largest slices and the rest folded into one "other" row, largest first. */
export function rankedRows(
  slices: readonly Slice[] | undefined,
  names: { other: string; unnamed: string },
  max = 8,
): BarRow[] {
  const rows = (slices ?? [])
    .map((s, i) => ({
      key: s.key ?? `none-${i}`,
      label: s.label ?? names.unnamed,
      count: s.count ?? 0,
    }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
  if (rows.length <= max) {
    return rows;
  }
  const kept = rows.slice(0, max - 1);
  const rest = rows.slice(max - 1).reduce((sum, r) => sum + r.count, 0);
  return [...kept, { key: "other", label: names.other, count: rest }];
}
