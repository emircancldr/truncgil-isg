import { uploadMedia, UploadError } from "./upload";

const mockRequest = jest.fn();
const mockComplete = jest.fn();
jest.mock("@isg/api-client", () => ({
  requestUpload: (...args: unknown[]) => mockRequest(...args),
  completeUpload: (...args: unknown[]) => mockComplete(...args),
}));

const mockUpload = jest.fn();
jest.mock("expo-file-system", () => ({
  UploadType: { BINARY_CONTENT: 0 },
  File: class {
    size = 2000;
    upload = mockUpload;
  },
}));

beforeEach(() => {
  mockRequest.mockReset().mockResolvedValue({
    data: {
      attachmentId: "att-1",
      uploadUrl: "https://storage/put",
      headers: { "content-type": "image/jpeg", host: "storage", "x-amz-meta-a": "1" },
    },
  });
  mockComplete.mockReset().mockResolvedValue({});
  mockUpload.mockReset().mockResolvedValue({ status: 200 });
});

it("announces the size, puts the file to the signed address and completes it", async () => {
  const onProgress = jest.fn();
  mockUpload.mockImplementation(async (_url, options) => {
    options.onProgress({ bytesSent: 500, totalBytes: 2000 });
    return { status: 200 };
  });

  await expect(uploadMedia("file:///a.jpg", "image/jpeg", { onProgress })).resolves.toBe("att-1");

  expect(mockRequest.mock.calls[0][0]).toEqual({
    purpose: "REPORT",
    contentType: "image/jpeg",
    sizeBytes: 2000,
  });
  const [url, options] = mockUpload.mock.calls[0];
  expect(url).toBe("https://storage/put");
  expect(options.httpMethod).toBe("PUT");
  // The content type once, and not the headers the network layer sets itself.
  expect(options.headers).toEqual({ "Content-Type": "image/jpeg", "x-amz-meta-a": "1" });
  expect(onProgress).toHaveBeenCalledWith(0.25);
  expect(mockComplete.mock.calls[0][0]).toBe("att-1");
});

it("does not complete a file the storage refused", async () => {
  mockUpload.mockResolvedValue({ status: 403 });

  await expect(uploadMedia("file:///a.jpg", "image/jpeg")).rejects.toBeInstanceOf(UploadError);

  expect(mockComplete).not.toHaveBeenCalled();
});
