/**
 * How long a report has waited for triage. There is no SLA for triage itself (the clock starts
 * with the work order), so the queue uses fixed marks: within a working shift it is fresh, after
 * half a day it needs attention, after a day it is late.
 */
export type WaitingLevel = "fresh" | "aging" | "late";

const HOUR = 60 * 60 * 1000;
export const AGING_AFTER = 4 * HOUR;
export const LATE_AFTER = 24 * HOUR;

export function waitingLevel(createdAt: string | Date, now: number = Date.now()): WaitingLevel {
  const waited = now - new Date(createdAt).getTime();
  if (waited >= LATE_AFTER) return "late";
  if (waited >= AGING_AFTER) return "aging";
  return "fresh";
}

/** Waiting time in the largest whole unit: minutes, hours or days. */
export function waitingParts(
  createdAt: string | Date,
  now: number = Date.now(),
): { value: number; unit: "minute" | "hour" | "day" } {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
  if (minutes < 60) return { value: minutes, unit: "minute" };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { value: hours, unit: "hour" };
  return { value: Math.floor(hours / 24), unit: "day" };
}
