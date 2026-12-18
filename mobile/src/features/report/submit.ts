import {
  ApiError,
  submitReport,
  type ReportDetail,
  type SubmitReport,
  type SubmitReportSource,
} from "@isg/api-client";
import type { LngLat, ReportTypeValue } from "@isg/api-client/report";
import { SubmitReportBody } from "@isg/api-client/zod";
import { Platform } from "react-native";

import { errorMessage } from "@/features/auth/error-message";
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

/** A file is missing on the server and could not be uploaded; the form keeps it for a retry. */
export class FilesMissingError extends Error {}

const source: SubmitReportSource = Platform.OS === "ios" ? "IOS" : "ANDROID";

/** The request body, checked with the schema generated from the API contract, as on the web. */
export function reportBody(draft: Draft, attachmentIds: string[]): SubmitReport {
  return SubmitReportBody.parse({
    type: draft.type,
    description: draft.description.trim(),
    source,
    position: { type: "Point", coordinates: draft.pin },
    categoryId: draft.categoryId,
    equipmentId: draft.equipmentId,
    locationId: draft.locationId,
    locationNote: draft.note.trim() || undefined,
    attachmentIds,
  });
}

/**
 * Sends the report under its own Idempotency-Key, so sending it again after a lost answer never
 * creates a second one. The API removes uploads that stay unused overnight; when it no longer
 * knows a file, all are uploaded once more.
 */
export async function sendReport(
  key: string,
  draft: Draft,
  finishUploads: (again?: boolean) => Promise<string[] | undefined>,
): Promise<ReportDetail> {
  const send = async (again: boolean) => {
    const attachmentIds = await finishUploads(again);
    if (!attachmentIds) {
      throw new FilesMissingError();
    }
    const headers = { "Idempotency-Key": key };
    return (await submitReport(reportBody(draft, attachmentIds), { headers })).data;
  };
  try {
    return await send(false);
  } catch (error) {
    if (error instanceof ApiError && error.code === "INVALID_ATTACHMENT") {
      return send(true);
    }
    throw error;
  }
}

/** The sentence shown above the form's buttons when the report could not be sent. */
export function submitErrorMessage(error: unknown): string {
  if (error instanceof FilesMissingError) {
    return tr.report.media.errors.UPLOAD;
  }
  const known = error instanceof ApiError && error.code ? tr.report.errors[error.code] : undefined;
  return known ?? errorMessage(error);
}
