import "fake-indexeddb/auto";

import { ApiError, type ReportDetail } from "@isg/api-client";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { offlineDb, type QueuedReport } from "./db";
import { processQueue, sendQueued, type SyncDeps } from "./sync";

const report = (key: string, createdAt = Date.now()): QueuedReport => ({
  key,
  createdAt,
  report: {
    type: "UNSAFE_CONDITION",
    description: "Pano kapağı açık",
    source: "WEB",
    position: { type: "Point", coordinates: [29.43, 40.8] },
  },
  media: [
    { localId: "a", kind: "PHOTO", mimeType: "image/jpeg", blob: new Blob(["x"]) },
    {
      localId: "b",
      kind: "PHOTO",
      mimeType: "image/jpeg",
      blob: new Blob(["y"]),
      attachmentId: "up-b",
    },
  ],
  state: "pending",
  attempts: 0,
});

function deps(overrides: Partial<SyncDeps> = {}) {
  let n = 0;
  return {
    upload: vi.fn(async () => `up-${++n}`),
    submit: vi.fn(
      async (key: string) => ({ id: `r-${key}`, reportNo: "BLD-2026-000001" }) as ReportDetail,
    ),
    ...overrides,
  } satisfies SyncDeps;
}

beforeEach(async () => {
  await offlineDb().reports.clear();
});

describe("sendQueued", () => {
  it("uploads only missing files, submits with the key and leaves the queue", async () => {
    await offlineDb().reports.put(report("k1"));
    const d = deps();

    const outcome = await sendQueued("k1", d);

    expect(outcome).toMatchObject({ status: "sent", report: { reportNo: "BLD-2026-000001" } });
    expect(d.upload).toHaveBeenCalledTimes(1);
    expect(d.submit).toHaveBeenCalledWith(
      "k1",
      expect.objectContaining({ attachmentIds: ["up-1", "up-b"] }),
    );
    expect(await offlineDb().reports.count()).toBe(0);
  });

  it("keeps the report and its uploads while offline", async () => {
    await offlineDb().reports.put(report("k2"));
    const d = deps({ submit: vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))) });

    expect(await sendQueued("k2", d)).toEqual({ status: "waiting" });

    const kept = await offlineDb().reports.get("k2");
    expect(kept).toMatchObject({ state: "pending", attempts: 1 });
    expect(kept?.media.map((m) => m.attachmentId)).toEqual(["up-1", "up-b"]);
  });

  it("marks a refused report as failed with the API code", async () => {
    await offlineDb().reports.put(report("k3"));
    const d = deps({
      submit: vi.fn(async () =>
        Promise.reject(new ApiError(422, { code: "OUTSIDE_SITE", detail: "Pin outside" })),
      ),
    });

    expect(await sendQueued("k3", d)).toMatchObject({ status: "failed", code: "OUTSIDE_SITE" });
    expect(await offlineDb().reports.get("k3")).toMatchObject({
      state: "failed",
      errorCode: "OUTSIDE_SITE",
    });
  });

  it("uploads again when old uploads were cleaned up", async () => {
    await offlineDb().reports.put(report("k4"));
    const submit = vi
      .fn<SyncDeps["submit"]>()
      .mockRejectedValueOnce(new ApiError(422, { code: "INVALID_ATTACHMENT" }))
      .mockResolvedValueOnce({ id: "r", reportNo: "BLD-2026-000002" } as ReportDetail);
    const d = deps({ submit });

    expect(await sendQueued("k4", d)).toMatchObject({ status: "sent" });
    expect(d.upload).toHaveBeenCalledTimes(3);
    expect(submit).toHaveBeenLastCalledWith(
      "k4",
      expect.objectContaining({ attachmentIds: ["up-2", "up-3"] }),
    );
  });

  it("tries a refused session again later", async () => {
    await offlineDb().reports.put(report("k5"));
    const d = deps({ submit: vi.fn(async () => Promise.reject(new ApiError(401, {}))) });

    expect(await sendQueued("k5", d)).toEqual({ status: "waiting" });
  });
});

describe("processQueue", () => {
  it("sends oldest first and stops at the first report that must wait", async () => {
    await offlineDb().reports.bulkPut([report("old", 1), report("new", 2)]);
    const submit = vi.fn<SyncDeps["submit"]>().mockRejectedValue(new TypeError("offline"));

    const outcomes = await processQueue(deps({ submit }));

    expect(outcomes).toEqual([{ status: "waiting" }]);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0][0]).toBe("old");
  });

  it("leaves failed reports alone", async () => {
    await offlineDb().reports.put({ ...report("f"), state: "failed" });
    const d = deps();

    expect(await processQueue(d)).toEqual([]);
    expect(d.submit).not.toHaveBeenCalled();
  });
});
