import { ApiError } from "@isg/api-client";

import { NetworkError } from "@/features/auth/transport";

import type { MediaItem } from "../media/use-media";
import { queueStore, type QueuedReport } from "./db";
import { discardQueued, queueReport, sendAll, sendQueued } from "./queue";

jest.mock("expo-sqlite", () => jest.requireActual("@/test/sqlite"));

const mockDrop = jest.fn();
jest.mock("./files", () => ({
  keepFile: async (_key: string, localId: string) => `${localId}.jpg`,
  keptUri: (key: string, name: string) => `file:///queue/${key}/${name}`,
  dropFiles: (key: string) => mockDrop(key),
}));

const mockUpload = jest.fn();
jest.mock("../upload", () => ({ uploadMedia: (...args: unknown[]) => mockUpload(...args) }));

const mockSubmit = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  submitReport: (...args: unknown[]) => mockSubmit(...args),
}));

const USER = "user-1";
const report: QueuedReport["report"] = {
  type: "FAULT",
  description: "Pompa su kaçırıyor.",
  source: "IOS",
  position: { type: "Point", coordinates: [37.3165, 37.0365] },
};
const photo = (localId: string, attachmentId?: string) =>
  ({
    localId,
    kind: "PHOTO",
    mimeType: "image/jpeg",
    uri: "file:///1.jpg",
    attachmentId,
  }) as MediaItem;

const queue = (key: string, media = [photo("m1")]) =>
  queueReport({
    key,
    userId: USER,
    report: { ...report, position: { ...report.position } },
    media,
  });
const kept = (key: string, userId = USER) => queueStore(userId, discardQueued).get(key);

beforeEach(() => {
  jest.clearAllMocks();
  mockUpload.mockResolvedValue("up-1");
  mockSubmit.mockResolvedValue({ data: { reportNo: "BLD-1" } });
});

it("uploads the kept files that have no id, sends under the key and empties the queue", async () => {
  await queue("k1", [photo("m1"), photo("m2", "up-before")]);

  await expect(sendQueued("k1", USER)).resolves.toMatchObject({ status: "sent" });

  expect(mockUpload.mock.calls).toEqual([["file:///queue/k1/m1.jpg", "image/jpeg"]]);
  expect(mockSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ attachmentIds: ["up-1", "up-before"] }),
    { headers: { "Idempotency-Key": "k1" } },
  );
  expect(await kept("k1")).toBeUndefined();
  expect(mockDrop).toHaveBeenCalledWith("k1");
});

it("keeps the report and what was uploaded while there is no connection", async () => {
  await queue("k2");
  mockSubmit.mockRejectedValue(new NetworkError());

  await expect(sendQueued("k2", USER)).resolves.toEqual({ status: "waiting" });

  expect(await kept("k2")).toMatchObject({
    state: "pending",
    attempts: 1,
    report,
    media: [{ file: "m1.jpg", attachmentId: "up-1" }],
  });
  expect(mockDrop).not.toHaveBeenCalled();
});

it("notes why the API refused a report", async () => {
  await queue("k3");
  mockSubmit.mockRejectedValue(new ApiError(422, { code: "OUTSIDE_SITE" }));

  await expect(sendQueued("k3", USER)).resolves.toMatchObject({ status: "failed" });

  expect(await kept("k3")).toMatchObject({ state: "failed", errorCode: "OUTSIDE_SITE" });
});

it("never sends one person's report in another's session", async () => {
  await queue("k4");

  await expect(sendQueued("k4", "user-2")).resolves.toEqual({ status: "waiting" });

  expect(mockSubmit).not.toHaveBeenCalled();
  expect(await queueStore("user-2", discardQueued).waiting()).toEqual([]);
  expect(await kept("k4")).toMatchObject({ state: "pending" });
});

it("sends a report once when asked twice at the same time", async () => {
  await queue("k5");

  const [first, second] = await Promise.all([sendQueued("k5", USER), sendQueued("k5", USER)]);

  expect(second).toBe(first);
  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(mockSubmit).toHaveBeenCalledTimes(1);
});

it("sends the waiting reports and stops at the first that has to wait", async () => {
  const userId = "user-3";
  for (const key of ["a1", "a2", "a3"]) {
    await queueReport({ key, userId, report, media: [] });
  }
  mockSubmit.mockResolvedValueOnce({ data: {} }).mockRejectedValue(new NetworkError());

  const outcomes = await sendAll(userId);

  expect(outcomes.map((o) => o.status)).toEqual(["sent", "waiting"]);
  expect(mockSubmit).toHaveBeenCalledTimes(2);
});
