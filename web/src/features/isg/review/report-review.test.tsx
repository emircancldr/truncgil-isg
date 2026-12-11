import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "../test-utils";

import { ReportReview } from "./report-review";

vi.mock("next/dynamic", () => ({ default: () => () => <div data-testid="map" /> }));

const api = vi.hoisted(() => ({ getReport: vi.fn(), reviewReport: vi.fn() }));
vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useGetReport: () => api.getReport(),
    useListCatalogSites: () => ({ data: { data: [] } }),
    useGetReportTimeline: () => ({
      isPending: false,
      isError: false,
      data: {
        data: {
          items: [
            {
              id: 1,
              eventType: "REPORT_SUBMIT",
              actorName: "Ayşe Yılmaz",
              occurredAt: "2026-12-15T07:30:00Z",
            },
          ],
        },
      },
    }),
    useGetWorkOrderTimeline: () => ({ isPending: true }),
    useListReportComments: () => ({ isPending: true }),
    useListWorkOrderComments: () => ({ isPending: true }),
    reviewReport: api.reviewReport,
  };
});

const report = {
  id: "r1",
  reportNo: "BL-2026-000041",
  type: "UNSAFE_CONDITION",
  status: "SUBMITTED",
  description: "Pano kapağı açık, kablolar görünüyor.",
  createdAt: "2026-12-15T07:30:00Z",
  source: "ANDROID",
  position: { type: "Point", coordinates: [29.1, 40.9] },
  attachments: [
    { id: "a1", kind: "PHOTO", url: "https://s/a1.jpg", thumbnailUrl: "https://s/t1.jpg" },
  ],
  context: { reporterName: "Ayşe Yılmaz", siteName: "Gebze", locationName: "Pres Holü" },
  version: 0,
};

const show = async (status: string, extra: object = {}) => {
  api.getReport.mockReturnValue({
    data: { data: { ...report, status, ...extra } },
    isPending: false,
  });
  const params = Promise.resolve({ id: "r1" });
  await act(async () => {
    renderWithApp(
      <Suspense>
        <ReportReview params={params} />
      </Suspense>,
    );
  });
};

beforeEach(() => api.reviewReport.mockResolvedValue({ data: {} }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReportReview", () => {
  it("shows the evidence, the place and who reported it", async () => {
    await show("SUBMITTED");

    expect(await screen.findByText("BL-2026-000041")).toBeDefined();
    expect(screen.getByText("Gebze · Pres Holü")).toBeDefined();
    expect(screen.getAllByText("Ayşe Yılmaz").length).toBeGreaterThan(0);
    expect(screen.getByText("Android uygulaması")).toBeDefined();
    expect(screen.getByRole("button", { name: "1 medyadan 1. medyayı aç" })).toBeDefined();
    expect(screen.getByTestId("map")).toBeDefined();
    expect(screen.getByText("Bildirim gönderildi")).toBeDefined();
  });

  it("opens a new report for review with the version it was read at", async () => {
    await show("SUBMITTED", { version: 4 });

    fireEvent.click(await screen.findByRole("button", { name: "İncelemeye al" }));

    await waitFor(() =>
      expect(api.reviewReport).toHaveBeenCalledWith("r1", { headers: { "If-Match": '"4"' } }),
    );
  });

  it("says where a converted report went", async () => {
    await show("CONVERTED", {
      context: {
        ...report.context,
        workOrder: { id: "w1", woNo: "IE-2026-000007", status: "ASSIGNED" },
      },
    });

    expect(await screen.findByText("İş emrine dönüştürüldü")).toBeDefined();
    expect(screen.getByText("IE-2026-000007")).toBeDefined();
    expect(screen.getByText("Atandı")).toBeDefined();
    expect(screen.queryByRole("button", { name: "İncelemeye al" })).toBeNull();
  });

  it("shows why a report was rejected", async () => {
    await show("REJECTED", { rejectionReason: "Fotoğraftaki alan tesis dışında." });

    expect(await screen.findByText("Fotoğraftaki alan tesis dışında.")).toBeDefined();
  });
});
