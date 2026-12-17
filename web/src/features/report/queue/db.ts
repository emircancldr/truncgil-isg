import type { SubmitReport } from "@isg/api-client";
import type { MediaKind } from "@isg/api-client/report";
import Dexie, { type EntityTable } from "dexie";

/**
 * Reports waiting to be sent, kept in IndexedDB so they survive a closed tab or a lost
 * connection (implementation plan, section 11.2; UAT-10). Photos and videos are stored as blobs;
 * an attachment id is remembered once a file is uploaded, so it is not uploaded twice.
 */
export type QueuedMedia = {
  localId: string;
  kind: MediaKind;
  mimeType: string;
  blob: Blob;
  attachmentId?: string;
};

export type QueueState = "pending" | "sending" | "failed";

export type QueuedReport = {
  /** The Idempotency-Key: sending again never creates a second report. */
  key: string;
  createdAt: number;
  report: Omit<SubmitReport, "attachmentIds">;
  media: QueuedMedia[];
  state: QueueState;
  attempts: number;
  /** API error code of the last refused attempt, such as OUTSIDE_SITE. */
  errorCode?: string;
  errorMessage?: string;
};

class OfflineDatabase extends Dexie {
  reports!: EntityTable<QueuedReport, "key">;

  constructor() {
    super("isg-offline");
    this.version(1).stores({ reports: "key, createdAt, state" });
  }
}

let instance: OfflineDatabase | undefined;

export function offlineDb(): OfflineDatabase {
  instance ??= new OfflineDatabase();
  return instance;
}
