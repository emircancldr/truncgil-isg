import { ApiError } from "@isg/api-client";

import { NetworkError } from "@/features/auth/transport";
import { tr } from "@/messages/tr";

import { FilesMissingError, sendReport, submitErrorMessage, type Draft } from "./submit";

const mockSubmit = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  submitReport: (...args: unknown[]) => mockSubmit(...args),
}));

const KEY = "0b6f3c1e-0000-4000-8000-000000000001";
const PHOTO = "0b6f3c1e-0000-4000-8000-00000000000a";
const FRESH = "0b6f3c1e-0000-4000-8000-00000000000b";
const draft: Draft = {
  type: "FAULT",
  pin: [37.3165, 37.0365],
  note: "  ",
  description: " Pompa su kaçırıyor. ",
};

beforeEach(() => mockSubmit.mockReset().mockResolvedValue({ data: { reportNo: "BLD-1" } }));

it("sends what was filled in under the form's own key", async () => {
  await expect(sendReport(KEY, draft, async () => [PHOTO])).resolves.toEqual({
    reportNo: "BLD-1",
  });

  expect(mockSubmit).toHaveBeenCalledWith(
    {
      type: "FAULT",
      description: "Pompa su kaçırıyor.",
      source: "IOS",
      position: { type: "Point", coordinates: [37.3165, 37.0365] },
      attachmentIds: [PHOTO],
    },
    { headers: { "Idempotency-Key": KEY } },
  );
});

it("uploads the files once more when the API has removed them", async () => {
  mockSubmit.mockRejectedValueOnce(new ApiError(422, { code: "INVALID_ATTACHMENT" }));
  const finish = jest.fn(async (again?: boolean) => [again ? FRESH : PHOTO]);

  await sendReport(KEY, draft, finish);

  expect(finish.mock.calls).toEqual([[false], [true]]);
  expect(mockSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ attachmentIds: [FRESH] }), {
    headers: { "Idempotency-Key": KEY },
  });
});

it("gives up after the second refusal of the files", async () => {
  mockSubmit.mockRejectedValue(new ApiError(422, { code: "INVALID_ATTACHMENT" }));

  await expect(sendReport(KEY, draft, async () => [PHOTO])).rejects.toThrow(ApiError);
  expect(mockSubmit).toHaveBeenCalledTimes(2);
});

it("sends nothing while a file is missing or the body breaks the contract", async () => {
  await expect(sendReport(KEY, draft, async () => undefined)).rejects.toThrow(FilesMissingError);
  const tooLong = { ...draft, description: "a".repeat(2001) };
  await expect(sendReport(KEY, tooLong, async () => [PHOTO])).rejects.toThrow();

  expect(mockSubmit).not.toHaveBeenCalled();
});

it("explains why a report could not be sent", () => {
  expect(submitErrorMessage(new ApiError(422, { code: "OUTSIDE_SITE" }))).toBe(
    tr.report.errors.OUTSIDE_SITE,
  );
  expect(submitErrorMessage(new FilesMissingError())).toBe(tr.report.media.errors.UPLOAD);
  expect(submitErrorMessage(new NetworkError())).toBe(tr.errors.network);
  expect(submitErrorMessage(new ApiError(500, {}))).toBe(tr.errors.generic);
});
