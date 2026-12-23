import type { SubmitReport, SubmitReportSource } from "@isg/api-client";
import type { LngLat, ReportTypeValue } from "@isg/api-client/report";
import { SubmitReportBody } from "@isg/api-client/zod";
import { Platform } from "react-native";

import { tr } from "@/messages/tr";

/** What the user filled in over the three steps. */
export type Draft = {
  type: ReportTypeValue;
  pin: LngLat;
  note: string;
  description: string;
  categoryId?: string;
  equipmentId?: string;
  /** From a scanned label. */
  locationId?: string;
};

const source: SubmitReportSource = Platform.OS === "ios" ? "IOS" : "ANDROID";

/**
 * The request body without the files, checked with the schema generated from the API contract, as
 * on the web. The files' ids are added when they have been uploaded.
 */
export function reportBody(draft: Draft): Omit<SubmitReport, "attachmentIds"> {
  const { attachmentIds: _none, ...body } = SubmitReportBody.parse({
    type: draft.type,
    description: draft.description.trim(),
    source,
    position: { type: "Point", coordinates: draft.pin },
    categoryId: draft.categoryId,
    equipmentId: draft.equipmentId,
    locationId: draft.locationId,
    locationNote: draft.note.trim() || undefined,
    attachmentIds: [],
  });
  return body;
}

/** The sentence shown above the form's buttons when the API refused the report. */
export const refusalMessage = (code?: string): string =>
  (code ? tr.report.errors[code] : undefined) ?? tr.errors.generic;
