import { submitReport, type ReportDetail } from "@isg/api-client";
import {
  oneAtATime,
  sendEntry,
  sendWaiting,
  type QueueStore,
  type SendDeps,
  type SendOutcome,
} from "@isg/api-client/queue";

import { uploadMedia } from "../upload";
import { offlineDb, type QueuedMedia, type QueuedReport } from "./db";

export type { SendOutcome };

export type SyncDeps = {
  upload: (blob: Blob, contentType: string) => Promise<string>;
  submit: SendDeps<QueuedMedia>["submit"];
};

const defaultDeps: SyncDeps = {
  upload: (blob, contentType) => uploadMedia(blob, contentType),
  submit: async (key, body): Promise<ReportDetail> =>
    (await submitReport(body, { headers: { "Idempotency-Key": key } })).data,
};

const store: QueueStore<QueuedReport> = {
  get: (key) => offlineDb().reports.get(key),
  update: (key, patch) => offlineDb().reports.update(key, patch),
  remove: (key) => offlineDb().reports.delete(key),
  waiting: () => offlineDb().reports.where("state").anyOf("pending", "sending").sortBy("createdAt"),
};

const sendDeps = (deps: SyncDeps): SendDeps<QueuedMedia> => ({
  upload: (item) => deps.upload(item.blob, item.mimeType),
  submit: deps.submit,
});

/** Sends one queued report from the browser's queue. */
export function sendQueued(key: string, deps: SyncDeps = defaultDeps): Promise<SendOutcome> {
  return sendEntry(key, store, sendDeps(deps));
}

/**
 * Sends every waiting report; one run at a time per tab (the Idempotency-Key keeps two tabs from
 * creating duplicates). Called when the app opens and when the browser goes online.
 */
export const processQueue = oneAtATime((deps: SyncDeps = defaultDeps) =>
  sendWaiting(store, sendDeps(deps)),
);
