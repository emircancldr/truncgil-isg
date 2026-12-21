import { act, renderHook, waitFor } from "@testing-library/react-native";

import { CameraDeniedError, type PickedFile } from "./pick";
import { useMedia } from "./use-media";

let mockId = 0;
jest.mock("expo-crypto", () => ({ randomUUID: () => `id-${++mockId}` }));

const mockPick = jest.fn();
const mockPending = jest.fn();
jest.mock("./pick", () => ({
  CameraDeniedError: class extends Error {},
  pickMedia: (...args: unknown[]) => mockPick(...args),
  pendingMedia: () => mockPending(),
}));

const mockPrepare = jest.fn();
jest.mock("./process", () => ({ preparePhoto: (...args: unknown[]) => mockPrepare(...args) }));

const mockUpload = jest.fn();
jest.mock("../upload", () => ({ uploadMedia: (...args: unknown[]) => mockUpload(...args) }));

const photo = (n: number): PickedFile => ({
  uri: `file:///${n}.heic`,
  mimeType: "image/heic",
  size: 4e6,
  width: 4032,
  height: 3024,
});
const video = (seconds: number): PickedFile => ({
  ...photo(0),
  uri: "file:///v.mp4",
  mimeType: "video/mp4",
  seconds,
});

beforeEach(() => {
  mockId = 0;
  mockPick.mockReset();
  mockPending.mockReset().mockResolvedValue([]);
  mockPrepare.mockReset().mockImplementation(async ({ uri }) => uri.replace("heic", "jpg"));
  mockUpload.mockReset().mockImplementation(async (uri: string) => `att-${uri}`);
});

async function setup() {
  const { result } = await renderHook(() => useMedia());
  return result;
}

it("turns photos into JPEGs and uploads each one", async () => {
  mockPick.mockResolvedValue([photo(1), photo(2)]);
  const result = await setup();

  await act(() => result.current.add("gallery"));

  await waitFor(() => expect(result.current.busy).toBe(false));
  expect(result.current.items.map((m) => [m.mimeType, m.status, m.attachmentId])).toEqual([
    ["image/jpeg", "uploaded", "att-file:///1.jpg"],
    ["image/jpeg", "uploaded", "att-file:///2.jpg"],
  ]);
});

it("keeps the first five photos and refuses a video over 30 seconds", async () => {
  const result = await setup();

  mockPick.mockResolvedValue([1, 2, 3, 4, 5, 6].map(photo));
  await act(() => result.current.add("gallery"));
  expect(result.current.items).toHaveLength(5);
  expect(result.current.error).toBe("TOO_MANY_PHOTOS");

  mockPick.mockResolvedValue([video(42)]);
  await act(() => result.current.add("video"));
  expect(result.current.items).toHaveLength(5);
  expect(result.current.error).toBe("VIDEO_TOO_LONG");
});

it("shows a failed upload and sends it again on request", async () => {
  mockPick.mockResolvedValue([video(12)]);
  mockUpload.mockRejectedValueOnce(new TypeError("Network request failed"));
  const result = await setup();

  await act(() => result.current.add("video"));
  expect(result.current.items[0].status).toBe("failed");
  expect(result.current.error).toBe("UPLOAD");

  await act(async () => result.current.retry(result.current.items[0].localId));
  expect(result.current.items[0].status).toBe("uploaded");
  expect(result.current.error).toBeNull();
  // Videos are not touched on the device.
  expect(mockPrepare).not.toHaveBeenCalled();
});

it("stops the upload of a removed file", async () => {
  mockPick.mockResolvedValue([video(5)]);
  mockUpload.mockReturnValue(new Promise(() => undefined));
  const result = await setup();
  await act(() => result.current.add("video"));
  expect(result.current.busy).toBe(true);

  await act(async () => result.current.remove(result.current.items[0].localId));

  expect(result.current.items).toHaveLength(0);
  expect(result.current.busy).toBe(false);
  expect(mockUpload.mock.calls[0][2].signal.aborted).toBe(true);
});

it("says when the camera is not allowed", async () => {
  mockPick.mockRejectedValue(new CameraDeniedError());
  const result = await setup();

  await act(() => result.current.add("camera"));

  expect(result.current.error).toBe("CAMERA_DENIED");
});

it("picks up a photo Android kept while it closed the app", async () => {
  mockPending.mockResolvedValue([photo(1)]);
  const result = await setup();

  await waitFor(() => expect(result.current.items[0]?.status).toBe("uploaded"));
});

it("finishes the uploads for the report: missing files only, or all of them again", async () => {
  mockPick.mockResolvedValue([photo(1), photo(2)]);
  mockUpload.mockResolvedValueOnce("first").mockRejectedValueOnce(new Error("offline"));
  const result = await setup();
  await act(() => result.current.add("gallery"));
  await waitFor(() => expect(result.current.error).toBe("UPLOAD"));

  mockUpload.mockRejectedValueOnce(new Error("offline"));
  await act(async () => expect(await result.current.finish()).toBeUndefined());
  mockUpload.mockResolvedValueOnce("second");
  await act(async () => expect(await result.current.finish()).toEqual(["first", "second"]));
  expect(result.current.error).toBeNull();

  mockUpload.mockResolvedValueOnce("third").mockResolvedValueOnce("fourth");
  await act(async () => expect(await result.current.finish(true)).toEqual(["third", "fourth"]));
});

it("takes only photos for a repair and uploads them as evidence", async () => {
  mockPending.mockResolvedValue([photo(9)]);
  const { result } = await renderHook(() => useMedia({ purpose: "EVIDENCE", photosOnly: true }));

  mockPick.mockResolvedValue([video(10), photo(1)]);
  await act(() => result.current.add("gallery"));

  await waitFor(() => expect(result.current.busy).toBe(false));
  expect(mockPick).toHaveBeenCalledWith("gallery", true);
  expect(result.current.error).toBe("PHOTOS_ONLY");
  // A photo the report form left behind on Android is not taken over.
  expect(mockPending).not.toHaveBeenCalled();
  expect(result.current.items.map((m) => m.attachmentId)).toEqual(["att-file:///1.jpg"]);
  expect(mockUpload).toHaveBeenCalledWith(
    "file:///1.jpg",
    "image/jpeg",
    expect.objectContaining({ purpose: "EVIDENCE" }),
  );
});
