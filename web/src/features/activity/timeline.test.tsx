import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { Timeline } from "./timeline";

const api = vi.hoisted(() => ({
  reportTimeline: vi.fn(),
  workOrderTimeline: vi.fn(),
  commentOnReport: vi.fn(),
  commentOnWorkOrder: vi.fn(),
}));
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useGetReportTimeline: (_id: string, _p: unknown, o: { query: { enabled: boolean } }) =>
      o.query.enabled ? api.reportTimeline() : { isPending: true },
    useGetWorkOrderTimeline: (_id: string, _p: unknown, o: { query: { enabled: boolean } }) =>
      o.query.enabled ? api.workOrderTimeline() : { isPending: true },
    useListReportComments: () =>
      loaded({ items: [{ id: "c1", authorName: "Murat Kaya", body: "Fotoğraf ekler misiniz?" }] }),
    useListWorkOrderComments: () => loaded({ items: [] }),
    commentOnReport: api.commentOnReport,
    commentOnWorkOrder: api.commentOnWorkOrder,
  };
});

beforeEach(() => {
  api.reportTimeline.mockReturnValue(
    loaded({
      items: [
        {
          id: 1,
          eventType: "REPORT_SUBMIT",
          actorName: "Ahmet Yılmaz",
          occurredAt: "2026-12-12T08:00:00Z",
        },
        {
          id: 2,
          eventType: "COMMENT",
          actorName: "Murat Kaya",
          occurredAt: "2026-12-12T09:00:00Z",
          details: { commentId: "c1" },
        },
        {
          id: 3,
          eventType: "COMMENT",
          actorName: "Murat Kaya",
          occurredAt: "2026-12-12T09:05:00Z",
          details: { commentId: "old" },
        },
      ],
    }),
  );
  api.workOrderTimeline.mockReturnValue(loaded({ items: [] }));
  api.commentOnReport.mockResolvedValue({ data: {} });
  api.commentOnWorkOrder.mockResolvedValue({ data: {} });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Timeline", () => {
  it("shows comments in their place in the history", () => {
    renderWithApp(<Timeline subject="report" id="r1" />);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items[0].textContent).toMatch(/Bildirim gönderildi/);
    expect(items[1].textContent).toMatch(/Murat Kaya/);
    expect(items[1].textContent).toMatch(/Fotoğraf ekler misiniz\?/);
    expect(items[2].textContent).toMatch(/Yorum artık görüntülenemiyor/);
  });

  it("sends a comment on a work order and clears the box", async () => {
    renderWithApp(<Timeline subject="workOrder" id="w1" />);
    const box = screen.getByLabelText("Yorum") as HTMLTextAreaElement;

    fireEvent.click(screen.getByRole("button", { name: "Yorum gönder" }));
    expect(screen.getByText("Bir şey yazın.")).toBeDefined();
    expect(api.commentOnWorkOrder).not.toHaveBeenCalled();

    fireEvent.change(box, { target: { value: "  Parça yarın gelecek.  " } });
    fireEvent.click(screen.getByRole("button", { name: "Yorum gönder" }));

    await waitFor(() =>
      expect(api.commentOnWorkOrder).toHaveBeenCalledWith("w1", { body: "Parça yarın gelecek." }),
    );
    await waitFor(() => expect(box.value).toBe(""));
    expect(api.commentOnReport).not.toHaveBeenCalled();
  });

  it("keeps the text when the comment is refused", async () => {
    api.commentOnReport.mockRejectedValue(new ApiError(403, { status: 403 }));
    renderWithApp(<Timeline subject="report" id="r1" />);
    const box = screen.getByLabelText("Yorum") as HTMLTextAreaElement;

    fireEvent.change(box, { target: { value: "Ne zaman bakılacak?" } });
    fireEvent.keyDown(box, { key: "Enter", metaKey: true });

    expect(await screen.findByRole("alert")).toBeDefined();
    expect(box.value).toBe("Ne zaman bakılacak?");
  });

  it("can show the history alone", () => {
    renderWithApp(<Timeline subject="report" id="r1" commentable={false} />);

    expect(screen.queryByLabelText("Yorum")).toBeNull();
  });
});
