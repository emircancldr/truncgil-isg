import type { ReportDetail, SubmitReport } from "../generated/model";
import { ApiError } from "../fetcher";

/**
 * The rules for reports that wait on the device for a connection (implementation plan, section
 * 11.2; UAT-01 and UAT-10). Web and mobile keep the queue in their own storage and share these.
 */

export type QueueState = "pending" | "sending" | "failed";

/** A photo or video of a queued report; each platform adds where the file itself is. */
export type QueuedFile = {
  localId: string;
  mimeType: string;
  /** Remembered once uploaded, so the file is not uploaded twice. */
  attachmentId?: string;
};

export type QueuedEntry<F extends QueuedFile = QueuedFile> = {
  /** The Idempotency-Key: sending again never creates a second report. */
  key: string;
  createdAt: number;
  report: Omit<SubmitReport, "attachmentIds">;
  media: F[];
  state: QueueState;
  attempts: number;
  /** API error code of the last refused attempt, such as OUTSIDE_SITE. */
  errorCode?: string;
  errorMessage?: string;
};

export type QueueStore<E> = {
  get: (key: string) => Promise<E | undefined>;
  update: (key: string, patch: Partial<E>) => Promise<unknown>;
  remove: (key: string) => Promise<unknown>;
  /** Entries to send, pending or interrupted while sending, oldest first. */
  waiting: () => Promise<E[]>;
};

export type SendDeps<F> = {
  upload: (file: F) => Promise<string>;
  submit: (key: string, body: SubmitReport) => Promise<ReportDetail>;
};

export type SendOutcome =
  | { status: "sent"; report: ReportDetail }
  /** No connection, server unreachable or session over: stays in the queue for later. */
  | { status: "waiting" }
  /** The API refused it (e.g. OUTSIDE_SITE); someone has to look at it. */
  | { status: "failed"; code?: string; message?: string };

/** Retrying cannot fix these; anything else (network, 5xx, 401, 429) is tried again later. */
export const isRefusal = (error: unknown): error is ApiError =>
  error instanceof ApiError &&
  error.status >= 400 &&
  error.status < 500 &&
  ![401, 403, 408, 425, 429].includes(error.status);

const underWay = new Map<string, Promise<SendOutcome>>();

/**
 * Sends one queued report. A call for a report that is already on its way gets the same result,
 * so the form and a retry in the background never upload its files twice.
 */
export function sendEntry<F extends QueuedFile>(
  key: string,
  store: QueueStore<QueuedEntry<F>>,
  deps: SendDeps<F>,
): Promise<SendOutcome> {
  let sending = underWay.get(key);
  if (!sending) {
    sending = send(key, store, deps).finally(() => underWay.delete(key));
    underWay.set(key, sending);
  }
  return sending;
}

/**
 * Uploads the files that have no attachment id yet, then submits with
 * the report's Idempotency-Key. Files uploaded long ago may have been removed by the API's
 * nightly cleanup of unlinked uploads (INVALID_ATTACHMENT); they are uploaded once more.
 */
async function send<F extends QueuedFile>(
  key: string,
  store: QueueStore<QueuedEntry<F>>,
  deps: SendDeps<F>,
): Promise<SendOutcome> {
  const entry = await store.get(key);
  if (!entry) {
    return { status: "waiting" };
  }
  await store.update(key, { state: "sending", attempts: entry.attempts + 1 });
  try {
    const report = await submitWithFreshUploads(entry, store, deps);
    await store.remove(key);
    return { status: "sent", report };
  } catch (error) {
    if (isRefusal(error)) {
      const refusal = { code: error.code, message: error.message };
      await store.update(key, {
        state: "failed",
        errorCode: refusal.code,
        errorMessage: refusal.message,
      });
      return { status: "failed", ...refusal };
    }
    await store.update(key, { state: "pending" });
    return { status: "waiting" };
  }
}

async function submitWithFreshUploads<F extends QueuedFile>(
  entry: QueuedEntry<F>,
  store: QueueStore<QueuedEntry<F>>,
  deps: SendDeps<F>,
  retried = false,
): Promise<ReportDetail> {
  const media = [...entry.media];
  for (const [i, file] of media.entries()) {
    if (!file.attachmentId) {
      media[i] = { ...file, attachmentId: await deps.upload(file) };
      await store.update(entry.key, { media });
    }
  }
  try {
    return await deps.submit(entry.key, {
      ...entry.report,
      attachmentIds: media.map((m) => m.attachmentId!),
    });
  } catch (error) {
    if (!retried && error instanceof ApiError && error.code === "INVALID_ATTACHMENT") {
      const fresh = media.map((file) => ({ ...file, attachmentId: undefined }));
      await store.update(entry.key, { media: fresh });
      return submitWithFreshUploads({ ...entry, media: fresh }, store, deps, true);
    }
    throw error;
  }
}

/** Sends every waiting report, oldest first. */
export async function sendWaiting<F extends QueuedFile>(
  store: QueueStore<QueuedEntry<F>>,
  deps: SendDeps<F>,
): Promise<SendOutcome[]> {
  const outcomes: SendOutcome[] = [];
  for (const entry of await store.waiting()) {
    const outcome = await sendEntry(entry.key, store, deps);
    outcomes.push(outcome);
    if (outcome.status === "waiting") {
      break; // Still offline: the rest would fail the same way.
    }
  }
  return outcomes;
}

/** A call made while one is under way gets its result instead of starting a second run. */
export function oneAtATime<A extends unknown[], R>(run: (...args: A) => Promise<R>) {
  let running: Promise<R> | null = null;
  return (...args: A): Promise<R> =>
    (running ??= run(...args).finally(() => {
      running = null;
    }));
}
