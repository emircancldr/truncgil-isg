import { submitReport } from "@isg/api-client";
import { sendEntry, type SendOutcome } from "@isg/api-client/queue";

import type { MediaItem } from "../media/use-media";
import { uploadMedia } from "../upload";
import { deleteReport, insertReport, queueStore, type QueuedReport } from "./db";
import { dropFiles, keepFile, keptUri } from "./files";

type NewReport = Pick<QueuedReport, "key" | "userId" | "report"> & { media: MediaItem[] };

const listeners = new Set<() => void>();

/** Tells when another report has been queued; returns how to stop being told. */
export function onQueued(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/**
 * Writes a report and copies of its files to the phone, before anything is sent: from here on a
 * lost connection or a closed app does not lose it.
 */
export async function queueReport({ media, ...entry }: NewReport): Promise<void> {
  const kept: QueuedReport["media"] = [];
  for (const { localId, kind, mimeType, uri, attachmentId } of media) {
    const file = await keepFile(entry.key, localId, uri);
    kept.push({ localId, kind, mimeType, file, attachmentId });
  }
  await insertReport({
    ...entry,
    createdAt: Date.now(),
    media: kept,
    state: "pending",
    attempts: 0,
  });
  listeners.forEach((listener) => listener());
}

export async function discardQueued(key: string): Promise<void> {
  await deleteReport(key);
  dropFiles(key);
}

/** Sends every report of this person that is waiting, the oldest first. */
export async function sendAll(userId: string): Promise<SendOutcome[]> {
  const outcomes: SendOutcome[] = [];
  for (const { key } of await queueStore(userId, discardQueued).waiting()) {
    const outcome = await sendQueued(key, userId);
    outcomes.push(outcome);
    if (outcome.status === "waiting") {
      break; // Still no connection: the rest would fail the same way.
    }
  }
  return outcomes;
}

export function sendQueued(key: string, userId: string): Promise<SendOutcome> {
  return sendEntry(key, queueStore(userId, discardQueued), {
    upload: (item) => uploadMedia(keptUri(key, item.file), item.mimeType),
    submit: async (idempotencyKey, body) =>
      (await submitReport(body, { headers: { "Idempotency-Key": idempotencyKey } })).data,
  });
}
