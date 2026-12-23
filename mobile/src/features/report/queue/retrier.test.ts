import type { SendOutcome } from "@isg/api-client/queue";

import { createRetrier, retryDelay } from "./retrier";

const waiting: SendOutcome[] = [{ status: "waiting" }];
const sent: SendOutcome[] = [{ status: "sent", report: {} }];
const pass = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("doubles the pause up to five minutes", () => {
  expect([0, 1, 2, 3].map(retryDelay)).toEqual([5000, 10000, 20000, 40000]);
  expect(retryDelay(20)).toBe(300000);
});

it("keeps trying at growing intervals until nothing is waiting", async () => {
  const send = jest.fn().mockResolvedValue(waiting);
  const retrier = createRetrier(send);
  retrier.now();
  await pass(0);
  expect(send).toHaveBeenCalledTimes(1);

  await pass(5000);
  await pass(9999);
  expect(send).toHaveBeenCalledTimes(2);
  send.mockResolvedValue(sent);
  await pass(1);
  expect(send).toHaveBeenCalledTimes(3);

  await pass(600000);
  expect(send).toHaveBeenCalledTimes(3);
});

it("starts the pauses over when the connection returns", async () => {
  const send = jest.fn().mockResolvedValue(waiting);
  const retrier = createRetrier(send);
  retrier.now();
  await pass(5000 + 10000);
  expect(send).toHaveBeenCalledTimes(3);

  retrier.now();
  await pass(5000);
  expect(send).toHaveBeenCalledTimes(5);
});

it("tries again when the queue could not be read, and stops when told", async () => {
  const send = jest.fn().mockRejectedValueOnce(new Error("locked")).mockResolvedValue(waiting);
  const retrier = createRetrier(send);
  retrier.now();
  await pass(5000);
  expect(send).toHaveBeenCalledTimes(2);

  retrier.stop();
  await pass(600000);
  expect(send).toHaveBeenCalledTimes(2);
});

it("looks again shortly after a report is queued", async () => {
  const send = jest.fn().mockResolvedValue([]);
  createRetrier(send).soon();

  await pass(4999);
  expect(send).not.toHaveBeenCalled();
  await pass(1);
  expect(send).toHaveBeenCalledTimes(1);
});
