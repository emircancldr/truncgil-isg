import type { SubmitReportType } from "../generated/model";

/**
 * The four kinds of report (implementation plan, section 5.1). The API refuses unsafe conditions
 * and faults without a photo (PHOTO_REQUIRED); the form asks for one up front.
 */
export const REPORT_TYPES = [
  { value: "UNSAFE_CONDITION", icon: "triangle", photoRequired: true },
  { value: "UNSAFE_ACT", icon: "user", photoRequired: false },
  { value: "NEAR_MISS", icon: "zap", photoRequired: false },
  { value: "FAULT", icon: "wrench", photoRequired: true },
] as const satisfies readonly {
  value: SubmitReportType;
  icon: string;
  photoRequired: boolean;
}[];

export type ReportTypeValue = (typeof REPORT_TYPES)[number]["value"];

export function photoRequired(type: ReportTypeValue | undefined): boolean {
  return REPORT_TYPES.some((t) => t.value === type && t.photoRequired);
}
