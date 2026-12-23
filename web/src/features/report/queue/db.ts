import type { QueuedEntry, QueuedFile } from "@isg/api-client/queue";
import type { MediaKind } from "@isg/api-client/report";
import Dexie, { type EntityTable } from "dexie";

/**
 * Reports waiting to be sent, kept in IndexedDB so they survive a closed tab or a lost
 * connection (implementation plan, section 11.2; UAT-10). Photos and videos are stored as blobs;
 * an attachment id is remembered once a file is uploaded, so it is not uploaded twice.
 */
export type QueuedMedia = QueuedFile & {
  kind: MediaKind;
  blob: Blob;
};

export type QueuedReport = QueuedEntry<QueuedMedia>;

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
