export const UNIT_MINUTES = { minutes: 1, hours: 60, days: 1440 } as const;
export type DurationUnit = keyof typeof UNIT_MINUTES;
export const DURATION_UNITS = Object.keys(UNIT_MINUTES) as DurationUnit[];

/** A duration in the largest unit that keeps it whole: 2880 is 2 days, 90 stays 90 minutes. */
export function wholeUnits(minutes: number): { count: number; unit: DurationUnit } {
  const unit =
    (["days", "hours"] as const).find((u) => minutes > 0 && minutes % UNIT_MINUTES[u] === 0) ??
    "minutes";
  return { count: minutes / UNIT_MINUTES[unit], unit };
}
