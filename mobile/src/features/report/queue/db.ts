import type { QueuedEntry, QueuedFile, QueueStore } from "@isg/api-client/queue";
import type { MediaKind } from "@isg/api-client/report";
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

export type QueuedMedia = QueuedFile & {
  kind: MediaKind;
  /** File name inside the report's own folder; the folder's path can change with an app update. */
  file: string;
};

/** A report waiting on this phone, sent only while the person who wrote it is signed in. */
export type QueuedReport = QueuedEntry<QueuedMedia> & { userId: string };

const SCHEMA = `CREATE TABLE IF NOT EXISTS reports (
  key TEXT PRIMARY KEY NOT NULL,
  userId TEXT NOT NULL,
  createdAt INTEGER NOT NULL,
  state TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  report TEXT NOT NULL,
  media TEXT NOT NULL,
  errorCode TEXT,
  errorMessage TEXT
)`;

/** The columns that change after a report is queued. */
const CHANGING = ["state", "attempts", "media", "errorCode", "errorMessage"] as const;

type Row = Omit<QueuedReport, "report" | "media" | "errorCode" | "errorMessage"> & {
  report: string;
  media: string;
  errorCode: string | null;
  errorMessage: string | null;
};

let opened: Promise<SQLiteDatabase> | undefined;

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

/** Tells when the queue changes, for the screens that list it; returns how to stop. */
export function onQueueChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function database(): Promise<SQLiteDatabase> {
  opened ??= openDatabaseAsync("isg-offline.db").then(async (db) => {
    await db.execAsync(SCHEMA);
    return db;
  });
  // A failed start is tried again on the next call.
  opened.catch(() => (opened = undefined));
  return opened;
}

const toReport = (row: Row): QueuedReport => ({
  ...row,
  report: JSON.parse(row.report),
  media: JSON.parse(row.media),
  errorCode: row.errorCode ?? undefined,
  errorMessage: row.errorMessage ?? undefined,
});

export async function insertReport(entry: QueuedReport): Promise<void> {
  const db = await database();
  // The same form sent again replaces what it queued before.
  await db.runAsync(
    `INSERT OR REPLACE INTO reports
      (key, userId, createdAt, state, attempts, report, media) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.key,
      entry.userId,
      entry.createdAt,
      entry.state,
      entry.attempts,
      JSON.stringify(entry.report),
      JSON.stringify(entry.media),
    ],
  );
  changed();
}

export async function deleteReport(key: string): Promise<void> {
  const db = await database();
  await db.runAsync("DELETE FROM reports WHERE key = ?", [key]);
  changed();
}

/** Everything of this person still on the phone, the newest first. */
export async function listReports(userId: string): Promise<QueuedReport[]> {
  const db = await database();
  const rows = await db.getAllAsync<Row>(
    "SELECT * FROM reports WHERE userId = ? ORDER BY createdAt DESC",
    [userId],
  );
  return rows.map(toReport);
}

/** The queue of one person, as the shared sending rules read and change it. */
export function queueStore(
  userId: string,
  remove: (key: string) => Promise<void>,
): QueueStore<QueuedReport> {
  return {
    async get(key) {
      const db = await database();
      const row = await db.getFirstAsync<Row>(
        "SELECT * FROM reports WHERE key = ? AND userId = ?",
        [key, userId],
      );
      return row ? toReport(row) : undefined;
    },
    async update(key, patch) {
      const columns = CHANGING.filter((column) => column in patch);
      const values = columns.map((column) =>
        column === "media" ? JSON.stringify(patch.media) : (patch[column] ?? null),
      );
      const db = await database();
      await db.runAsync(
        `UPDATE reports SET ${columns.map((c) => `${c} = ?`).join(", ")} WHERE key = ?`,
        [...values, key],
      );
      changed();
    },
    remove,
    async waiting() {
      const db = await database();
      const rows = await db.getAllAsync<Row>(
        `SELECT * FROM reports WHERE userId = ? AND state IN ('pending', 'sending')
          ORDER BY createdAt`,
        [userId],
      );
      return rows.map(toReport);
    },
  };
}
