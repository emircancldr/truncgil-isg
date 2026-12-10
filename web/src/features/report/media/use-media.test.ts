import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useMedia } from "./use-media";

vi.mock("./process", () => ({
  preparePhoto: vi.fn(async (file: Blob) => new Blob([file], { type: "image/jpeg" })),
  videoDuration: vi.fn(async () => 10),
}));
let uploads = 0;
vi.mock("../upload", () => ({
  uploadMedia: vi.fn(async () => `att-${++uploads}`),
}));

beforeEach(() => {
  uploads = 0;
  let n = 0;
  URL.createObjectURL = vi.fn(() => `blob:preview-${++n}`);
  URL.revokeObjectURL = vi.fn();
});

const photo = (name: string) => new File(["x"], name, { type: "image/jpeg" });

describe("useMedia", () => {
  it("keeps every photo's preview and upload when several are added at once", async () => {
    const { result } = renderHook(() => useMedia());

    await act(() => result.current.add([photo("a.jpg"), photo("b.jpg")]));

    await waitFor(() =>
      expect(result.current.items.every((m) => m.status === "uploaded")).toBe(true),
    );
    expect(result.current.items).toHaveLength(2);
    expect(result.current.items.map((m) => m.previewUrl)).toEqual([
      "blob:preview-1",
      "blob:preview-2",
    ]);
    expect(result.current.items.map((m) => m.attachmentId).sort()).toEqual(["att-1", "att-2"]);
  });

  it("refuses a sixth photo and files of other types", async () => {
    const { result } = renderHook(() => useMedia());

    await act(() => result.current.add(Array.from({ length: 6 }, (_, i) => photo(`${i}.jpg`))));
    expect(result.current.items).toHaveLength(5);
    expect(result.current.error).toBe("TOO_MANY_PHOTOS");

    await act(() => result.current.add([new File(["x"], "a.pdf", { type: "application/pdf" })]));
    expect(result.current.error).toBe("UNSUPPORTED");
  });

  it("removes a file and frees its preview", async () => {
    const { result } = renderHook(() => useMedia());
    await act(() => result.current.add([photo("a.jpg")]));
    const [item] = result.current.items;

    act(() => result.current.remove(item.localId));

    expect(result.current.items).toHaveLength(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(item.previewUrl);
  });
});
