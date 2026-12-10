import { ApiError, submitReport, type ReportDetail } from "@isg/api-client";

import { uploadMedia } from "../upload";
import { offlineDb, type QueuedReport } from "./db";

export type SendOutcome =
  | { status: "sent"; report: ReportDetail }
  /** No connection, server unreachable or session over: stays in the queue for later. */
  | { status: "waiting" }
  /** The API refused it (e.g. OUTSIDE_SITE); someone has to look at it. */
  | { status: "failed"; code?: string; message?: string };

export type SyncDeps = {
  upload: (blob: Blob, contentType: string) => Promise<string>;
  submit: (key: string, body: Parameters<typeof submitReport>[0]) => Promise<ReportDetail>;
};

const defaultDeps: SyncDeps = {
  upload: (blob, contentType) => uploadMedia(blob, contentType),
  submit: async (key, body) =>
    (await submitReport(body, { headers: { "Idempotency-Key": key } })).data,
};

/** Retrying cannot fix these; anything else (network, 5xx, 401, 429) is tried again later. */
const isRefusal = (error: unknown): error is ApiError =>
  error instanceof ApiError &&
  error.status >= 400 &&
  error.status < 500 &&
  ![401, 403, 408, 425, 429].includes(error.status);

/**
 * Sends one queued report: uploads the files that have no attachment id yet, then submits with
 * the report's Idempotency-Key. Files uploaded long ago may have been removed by the API's
 * nightly cleanup of unlinked uploads (INVALID_ATTACHMENT); they are uploaded once more.
 */
export async function sendQueued(key: string, deps: SyncDeps = defaultDeps): Promise<SendOutcome> {
  const db = offlineDb();
  const entry = await db.reports.get(key);
  if (!entry) {
    return { status: "waiting" };
  }
  await db.reports.update(key, { state: "sending", attempts: entry.attempts + 1 });
  try {
    const report = await submitWithFreshUploads(entry, deps);
    await db.reports.delete(key);
    return { status: "sent", report };
  } catch (error) {
    if (isRefusal(error)) {
      await db.reports.update(key, {
        state: "failed",
        errorCode: error.code,
        errorMessage: error.message,
      });
      return { status: "failed", code: error.code, message: error.message };
    }
    await db.reports.update(key, { state: "pending" });
    return { status: "waiting" };
  }
}

async function submitWithFreshUploads(entry: QueuedReport, deps: SyncDeps, retried = false) {
  const db = offlineDb();
  const media = [...entry.media];
  for (const [i, item] of media.entries()) {
    if (!item.attachmentId) {
      media[i] = { ...item, attachmentId: await deps.upload(item.blob, item.mimeType) };
      await db.reports.update(entry.key, { media });
    }
  }
  try {
    return await deps.submit(entry.key, {
      ...entry.report,
      attachmentIds: media.map((m) => m.attachmentId!),
    });
  } catch (error) {
    if (!retried && error instanceof ApiError && error.code === "INVALID_ATTACHMENT") {
      const fresh = media.map((item) => ({ ...item, attachmentId: undefined }));
      await db.reports.update(entry.key, { media: fresh });
      return submitWithFreshUploads({ ...entry, media: fresh }, deps, true);
    }
    throw error;
  }
}

let running: Promise<SendOutcome[]> | null = null;

/**
 * Sends every waiting report, oldest first; one run at a time per tab (the Idempotency-Key keeps
 * two tabs from creating duplicates). Called when the app opens and when the browser goes online.
 */
export function processQueue(deps: SyncDeps = defaultDeps): Promise<SendOutcome[]> {
  running ??= (async () => {
    try {
      const waiting = await offlineDb()
        .reports.where("state")
        .anyOf("pending", "sending")
        .sortBy("createdAt");
      const outcomes: SendOutcome[] = [];
      for (const entry of waiting) {
        const outcome = await sendQueued(entry.key, deps);
        outcomes.push(outcome);
        if (outcome.status === "waiting") {
          break; // Still offline: the rest would fail the same way.
        }
      }
      return outcomes;
    } finally {
      running = null;
    }
  })();
  return running;
}
