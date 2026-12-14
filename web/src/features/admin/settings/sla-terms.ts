import { UNIT_MINUTES, wholeUnits, type DurationUnit } from "@/features/isg/duration";

/** A duration as it is typed: the number as text, and its unit. */
export type Typed = { amount: string; unit: DurationUnit };

const MAX_RESPONSE = 30 * UNIT_MINUTES.days;
const MAX_RESOLUTION = 365 * UNIT_MINUTES.days;

export function typed(minutes: number): Typed {
  const { count, unit } = wholeUnits(minutes);
  return { amount: String(count), unit };
}

/** Whole minutes, or undefined when the text is not a whole number of at least 1. */
export function toMinutes({ amount, unit }: Typed): number | undefined {
  const text = amount.trim();
  return /^[1-9]\d{0,6}$/.test(text) ? Number(text) * UNIT_MINUTES[unit] : undefined;
}

export type Problem = "amount" | "order" | "response" | "resolution";

/** The API's own limits, checked first so the reason appears next to the fields. */
export function problemOf(response?: number, resolution?: number): Problem | null {
  if (response === undefined || resolution === undefined) return "amount";
  if (response > MAX_RESPONSE) return "response";
  if (resolution > MAX_RESOLUTION) return "resolution";
  return resolution < response ? "order" : null;
}
