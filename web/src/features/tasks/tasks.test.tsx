import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";
import type { MediaItem } from "@/features/report/media/use-media";

import { TaskList } from "./task-list";
import { TaskScreen } from "./task-screen";

const api = vi.hoisted(() => ({
  getWorkOrder: vi.fn(),
  searchWorkOrders: vi.fn(),
  startWorkOrder: vi.fn(),
  holdWorkOrder: vi.fn(),
  resumeWorkOrder: vi.fn(),
  resolveWorkOrder: vi.fn(),
}));
const media = vi.hoisted(() => ({ items: [] as unknown[], add: vi.fn() }));
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useGetMe: () => loaded({ id: "me" }),
    useGetWorkOrder: () => api.getWorkOrder(),
    useSearchWorkOrders: (params: unknown) => api.searchWorkOrders(params),
    useGetReport: () =>
      loaded({
        description: "Söndürücünün ibresi kırmızıda.",
        context: { siteName: "Gebze", locationName: "B Blok", equipmentName: "YS-12" },
        attachments: [
          { id: "b1", kind: "PHOTO", url: "https://s/b1.jpg", thumbnailUrl: "https://s/t1.jpg" },
        ],
      }),
    useListCatalogSites: () => loaded([]),
    useGetWorkOrderTimeline: () => loaded({ items: [] }),
    useListWorkOrderComments: () => loaded({ items: [] }),
    startWorkOrder: api.startWorkOrder,
    holdWorkOrder: api.holdWorkOrder,
    resumeWorkOrder: api.resumeWorkOrder,
    resolveWorkOrder: api.resolveWorkOrder,
  };
});

// Photos go through canvas and object storage; the form only needs their upload state.
vi.mock("@/features/report/media/use-media", () => ({
  useMedia: () => ({
    items: media.items,
    error: null,
    add: media.add,
    remove: vi.fn(),
    retry: vi.fn(),
    busy: false,
  }),
}));

const task = {
  id: "w1",
  woNo: "IE-2026-000129",
  title: "Yangın söndürücünün basıncı kırmızı bölgede",
  description: "Söndürücü değiştirilecek.",
  status: "ASSIGNED",
  priority: "P2",
  unitId: "u1",
  assigneeId: "me",
  responseDueAt: "2026-12-12T15:00:00Z",
  resolutionDueAt: "2026-12-14T15:00:00Z",
  reports: [{ reportId: "r1", linkType: "ORIGIN" }],
  version: 7,
};
const ETAG = { headers: { "If-Match": '"7"' } };
const photo = (attachmentId?: string): MediaItem => ({
  localId: attachmentId ?? "local",
  kind: "PHOTO",
  mimeType: "image/jpeg",
  blob: new Blob(),
  previewUrl: "",
  status: attachmentId ? "uploaded" : "uploading",
  progress: attachmentId ? 1 : 0.4,
  attachmentId,
});

const show = async (extra: object = {}) => {
  api.getWorkOrder.mockReturnValue(loaded({ ...task, ...extra }));
  const params = Promise.resolve({ id: "w1" });
  await act(async () => {
    renderWithApp(
      <Suspense>
        <TaskScreen params={params} />
      </Suspense>,
    );
  });
};

beforeEach(() => {
  media.items = [];
  for (const send of [
    api.startWorkOrder,
    api.holdWorkOrder,
    api.resumeWorkOrder,
    api.resolveWorkOrder,
  ]) {
    send.mockResolvedValue({ data: {} });
  }
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("TaskList", () => {
  it("lists the person's own active work, then what they finished", () => {
    api.searchWorkOrders.mockReturnValue(
      loaded({ content: [{ ...task, status: "IN_PROGRESS" }], totalElements: 1 }),
    );
    renderWithApp(<TaskList />);

    expect(api.searchWorkOrders).toHaveBeenLastCalledWith(
      expect.objectContaining({
        assigneeId: "me",
        status: ["ASSIGNED", "IN_PROGRESS", "ON_HOLD"],
      }),
    );
    expect(screen.getByRole("link", { name: /Yangın söndürücünün/ }).getAttribute("href")).toBe(
      "/gorevlerim/w1",
    );

    fireEvent.click(screen.getByRole("radio", { name: "Tamamlanan" }));

    expect(api.searchWorkOrders).toHaveBeenLastCalledWith(
      expect.objectContaining({ assigneeId: "me", status: ["RESOLVED", "CLOSED"] }),
    );
  });

  it("says the list did not load instead of claiming there is no work, and tries again", () => {
    const refetch = vi.fn();
    api.searchWorkOrders.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      isFetching: false,
      refetch,
    });
    renderWithApp(<TaskList />);

    expect(screen.getByRole("alert").textContent).toContain("Görevler yüklenemedi.");
    expect(screen.queryByText(/Üzerinizde açık görev yok/)).toBeNull();
    expect(screen.queryByText("Görev yok")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tekrar dene" }));
    expect(refetch).toHaveBeenCalled();
  });
});

describe("TaskScreen", () => {
  it("shows what was reported and where, without the reporter", async () => {
    await show();

    expect(screen.getByText("Söndürücünün ibresi kırmızıda.")).toBeDefined();
    expect(screen.getByText("Gebze · B Blok · YS-12")).toBeDefined();
    const photos = screen.getByRole("list", { name: "Bildirilen durum" });
    expect(within(photos).getAllByRole("button")).toHaveLength(1);
  });

  it("lets the assignee start the work with the version they read", async () => {
    await show();

    fireEvent.click(screen.getByRole("button", { name: "İşe başla" }));

    await waitFor(() => expect(api.startWorkOrder).toHaveBeenCalledWith("w1", ETAG));
  });

  it("does not let anyone else start it", async () => {
    await show({ assigneeId: "someone" });

    expect(screen.queryByRole("button", { name: "İşe başla" })).toBeNull();
    expect(screen.getByText(/başka bir personele atanmış/)).toBeDefined();
  });

  it("puts the work on hold, asking for a note when the reason is other", async () => {
    await show({ status: "IN_PROGRESS" });
    fireEvent.click(screen.getByRole("radio", { name: "Beklet" }));

    fireEvent.change(screen.getByLabelText("Bekleme nedeni"), { target: { value: "OTHER" } });
    fireEvent.click(screen.getByRole("button", { name: "Beklemeye al" }));
    expect(screen.getByText(/"Diğer" seçildiğinde bir not yazın/)).toBeDefined();
    expect(api.holdWorkOrder).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Not"), { target: { value: "Vana bekleniyor." } });
    fireEvent.click(screen.getByRole("button", { name: "Beklemeye al" }));

    await waitFor(() =>
      expect(api.holdWorkOrder).toHaveBeenCalledWith(
        "w1",
        { reason: "OTHER", note: "Vana bekleniyor." },
        ETAG,
      ),
    );
  });

  it("shows why the work waits and resumes it", async () => {
    await show({
      status: "ON_HOLD",
      holds: [{ reason: "MATERIAL", note: "Yedek parça", startedAt: "2026-12-12T09:00:00Z" }],
    });

    expect(screen.getByText(/Beklemede: Malzeme bekleniyor/)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "İşe devam et" }));

    await waitFor(() => expect(api.resumeWorkOrder).toHaveBeenCalledWith("w1", ETAG));
  });

  it("finishes the work only with an uploaded photo and a note", async () => {
    await show({ status: "IN_PROGRESS" });

    fireEvent.click(screen.getByRole("button", { name: "İşi tamamla" }));
    expect(screen.getByText("En az bir onarım fotoğrafı ekleyin.")).toBeDefined();
    expect(screen.getByText("Yapılan işi yazın.")).toBeDefined();
    expect(api.resolveWorkOrder).not.toHaveBeenCalled();

    cleanup();
    media.items = [photo("a9"), photo()];
    await show({ status: "IN_PROGRESS" });
    fireEvent.change(screen.getByLabelText("Yapılan iş"), {
      target: { value: "Söndürücü yenisiyle değiştirildi." },
    });
    fireEvent.click(screen.getByRole("button", { name: "İşi tamamla" }));
    expect(screen.getByText(/Fotoğrafların yüklenmesini bekleyin/)).toBeDefined();
    expect(api.resolveWorkOrder).not.toHaveBeenCalled();

    cleanup();
    media.items = [photo("a9")];
    await show({ status: "IN_PROGRESS" });
    fireEvent.change(screen.getByLabelText("Yapılan iş"), {
      target: { value: "Söndürücü yenisiyle değiştirildi." },
    });
    fireEvent.click(screen.getByRole("button", { name: "İşi tamamla" }));

    await waitFor(() =>
      expect(api.resolveWorkOrder).toHaveBeenCalledWith(
        "w1",
        { resolutionNote: "Söndürücü yenisiyle değiştirildi.", attachmentIds: ["a9"] },
        ETAG,
      ),
    );
  });

  it("lets a manager hold the work but not finish it for the assignee", async () => {
    await show({ status: "IN_PROGRESS", assigneeId: "someone" });

    expect(screen.queryByRole("button", { name: "İşi tamamla" })).toBeNull();
    expect(screen.getByRole("button", { name: "Beklemeye al" })).toBeDefined();
  });
});
