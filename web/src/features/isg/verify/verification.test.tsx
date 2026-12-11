import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "../test-utils";

import { VerificationList } from "./verification-list";
import { VerificationScreen } from "./verification-screen";

const api = vi.hoisted(() => ({
  getWorkOrder: vi.fn(),
  searchWorkOrders: vi.fn(),
  verifyWorkOrder: vi.fn(),
  reopenWorkOrder: vi.fn(),
  cancelWorkOrder: vi.fn(),
}));
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useGetWorkOrder: () => api.getWorkOrder(),
    useSearchWorkOrders: (params: unknown) => api.searchWorkOrders(params),
    useGetReport: () =>
      loaded({
        description: "Pano kapağı açık.",
        attachments: [
          { id: "b1", kind: "PHOTO", url: "https://s/b1.jpg", thumbnailUrl: "https://s/tb1.jpg" },
          { id: "v1", kind: "VIDEO", url: "https://s/v1.mp4" },
        ],
      }),
    useListCatalogUnits: () => loaded([{ id: "u1", name: "Bakım" }]),
    useGetWorkOrderTimeline: () => loaded({ items: [] }),
    useGetReportTimeline: () => ({ isPending: true }),
    useListWorkOrderComments: () => loaded({ items: [] }),
    useListReportComments: () => ({ isPending: true }),
    verifyWorkOrder: api.verifyWorkOrder,
    reopenWorkOrder: api.reopenWorkOrder,
    cancelWorkOrder: api.cancelWorkOrder,
  };
});

const workOrder = {
  id: "w1",
  woNo: "IE-2026-000007",
  title: "Pano kablosu",
  status: "RESOLVED",
  priority: "P1",
  unitId: "u1",
  resolvedAt: "2026-12-16T10:00:00Z",
  resolutionNote: "Kapak değiştirildi, kablolar kanala alındı.",
  interimMeasure: "Alan şeritle kapatıldı.",
  reports: [{ reportId: "r1", linkType: "ORIGIN" }],
  evidence: [
    { id: "a1", kind: "PHOTO", url: "https://s/a1.jpg", thumbnailUrl: "https://s/ta1.jpg" },
    { id: "a2", kind: "PHOTO", url: "https://s/a2.jpg", thumbnailUrl: "https://s/ta2.jpg" },
  ],
  version: 5,
};
const ETAG = { headers: { "If-Match": '"5"' } };

const show = async (extra: object = {}) => {
  api.getWorkOrder.mockReturnValue({ ...loaded({ ...workOrder, ...extra }) });
  const params = Promise.resolve({ id: "w1" });
  await act(async () => {
    renderWithApp(
      <Suspense>
        <VerificationScreen params={params} />
      </Suspense>,
    );
  });
};

beforeEach(() => {
  for (const send of [api.verifyWorkOrder, api.reopenWorkOrder, api.cancelWorkOrder]) {
    send.mockResolvedValue({ data: {} });
  }
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("VerificationScreen", () => {
  it("puts the reported photos next to the repair photos", async () => {
    await show();

    const before = screen.getByRole("list", { name: "Önce: bildirilen durum" });
    const after = screen.getByRole("list", { name: "Sonra: onarım sonrası" });
    expect(within(before).getAllByRole("button")).toHaveLength(1);
    expect(within(after).getAllByRole("button")).toHaveLength(2);
    expect(screen.getByText("Kapak değiştirildi, kablolar kanala alındı.")).toBeDefined();
    expect(screen.getByText("Pano kapağı açık.")).toBeDefined();
    expect(screen.getByText(/Alan şeritle kapatıldı/)).toBeDefined();
  });

  it("closes the work order with the version it was read at", async () => {
    await show();

    fireEvent.click(screen.getByRole("button", { name: "Doğrula ve kapat" }));

    await waitFor(() => expect(api.verifyWorkOrder).toHaveBeenCalledWith("w1", ETAG));
  });

  it("sends the work back only with a reason", async () => {
    await show();
    fireEvent.click(screen.getByRole("radio", { name: "Geri gönder" }));

    fireEvent.click(screen.getByRole("button", { name: "İşi geri gönder" }));
    expect(screen.getByText("Gerekçe yazın.")).toBeDefined();
    expect(api.reopenWorkOrder).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Geri gönderme gerekçesi"), {
      target: { value: "Kanal kapağı eksik." },
    });
    fireEvent.click(screen.getByRole("button", { name: "İşi geri gönder" }));

    await waitFor(() =>
      expect(api.reopenWorkOrder).toHaveBeenCalledWith(
        "w1",
        { reason: "Kanal kapağı eksik." },
        ETAG,
      ),
    );
  });

  it("offers no decision once the work order is closed", async () => {
    await show({ status: "CLOSED", closedAt: "2026-12-16T12:00:00Z" });

    expect(screen.getByText(/Bu iş sonuçlandı/)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Doğrula ve kapat" })).toBeNull();
  });
});

describe("VerificationList", () => {
  it("lists resolved work, the most urgent first, and marks late ones", () => {
    api.searchWorkOrders.mockReturnValue(
      loaded({
        content: [
          {
            id: "w1",
            woNo: "IE-2026-000007",
            title: "Pano kablosu",
            priority: "P1",
            unitId: "u1",
            overdue: true,
            resolutionDueAt: "2026-12-15T17:00:00Z",
          },
        ],
        totalElements: 1,
      }),
    );
    renderWithApp(<VerificationList />);

    expect(api.searchWorkOrders).toHaveBeenCalledWith(
      expect.objectContaining({ status: ["RESOLVED"], sort: ["resolutionDueAt,asc"] }),
    );
    expect(screen.getByText("1 iş doğrulama bekliyor")).toBeDefined();
    expect(screen.getByText("Bakım")).toBeDefined();
    expect(screen.getByText(/Termin geçti/)).toBeDefined();
    expect(screen.getByRole("link", { name: /IE-2026-000007/ }).getAttribute("href")).toBe(
      "/isg/dogrulama/w1",
    );
  });
});
