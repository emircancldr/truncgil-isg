import type { AuditLogView } from "@isg/api-client";

export type Change = { field: string; before?: unknown; after?: unknown };

/** Parts of a snapshot that say nothing about the change itself. */
const HIDDEN = new Set(["id", "version", "updatedAt", "updatedBy", "description", "key", "kind"]);

type Snapshot = Record<string, unknown>;
const asObject = (value: unknown): Snapshot =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Snapshot) : {};

const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);
const same = (a: unknown, b: unknown) =>
  (isEmpty(a) && isEmpty(b)) || JSON.stringify(a) === JSON.stringify(b);

/**
 * The fields that differ between the two snapshots. Without a snapshot from before, such as for
 * a new record, that is everything that was filled in.
 */
export function changesOf(entry: AuditLogView): Change[] {
  const before = asObject(entry.before);
  const after = asObject(entry.after);
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((field) => !HIDDEN.has(field) && !same(before[field], after[field]))
    .map((field) => ({ field, before: before[field], after: after[field] }));
}

/** A value both snapshots can name the record by, the newest first. */
export function snapshotValue(entry: AuditLogView, field: string): unknown {
  return asObject(entry.after)[field] ?? asObject(entry.before)[field];
}
