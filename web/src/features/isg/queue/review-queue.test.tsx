import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "../test-utils";

import { ReviewQueue } from "./review-queue";

const navigation = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  search: new URLSearchParams(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace, push: navigation.push }),
  usePathname: () => "/isg/degerlendirme",
  useSearchParams: () => navigation.search,
}));

const api = vi.hoisted(() => ({ searchReports: vi.fn() }));
vi.mock("@isg/api-client", () => ({
  useSearchReports: (params: unknown) => api.searchReports(params),
  useListCatalogSites: () => ({ data: { data: [] } }),
  useListCatalogCategories: () => ({ data: { data: [] } }),
}));

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const page = {
  data: {
    content: [
      {
        id: "r1",
        reportNo: "BL-2026-000041",
        excerpt: "Pano kapağı açık, kablolar görünüyor",
        type: "UNSAFE_CONDITION",
        status: "SUBMITTED",
        locationName: "Pres Holü",
        reporterName: "Ayşe Yılmaz",
        attachmentCount: 2,
        createdAt: hoursAgo(30),
      },
      {
        id: "r2",
        reportNo: "BL-2026-000044",
        excerpt: "Forklift yaya yolunda hızlı geçti",
        type: "NEAR_MISS",
        status: "UNDER_REVIEW",
        reporterName: "Mehmet Kaya",
        createdAt: hoursAgo(1),
      },
    ],
    totalElements: 2,
  },
};

beforeEach(() => {
  navigation.search = new URLSearchParams();
  api.searchReports.mockReturnValue({ data: page, isPending: false, isError: false });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReviewQueue", () => {
  it("asks for waiting reports, longest waiting first, and shows how long they waited", () => {
    renderWithApp(<ReviewQueue />);

    expect(api.searchReports).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ["SUBMITTED", "UNDER_REVIEW"],
        sort: ["createdAt,asc"],
        page: 0,
      }),
    );
    expect(screen.getByText("2 bildirim")).toBeDefined();
    expect(screen.getByText("BL-2026-000041")).toBeDefined();
    expect(screen.getByText("1 gün")).toBeDefined();
    expect(screen.getByText("Pres Holü")).toBeDefined();
    expect(screen.getByText("İnceleniyor")).toBeDefined();
  });

  it("puts the newest first when the waiting column is sorted again", () => {
    renderWithApp(<ReviewQueue />);

    fireEvent.click(screen.getByRole("button", { name: /Bekleme/ }));

    expect(navigation.replace).toHaveBeenCalledWith("/isg/degerlendirme?sira=yeni", {
      scroll: false,
    });
  });

  it("keeps filters in the URL and opens a report on click", () => {
    renderWithApp(<ReviewQueue />);

    fireEvent.change(screen.getByLabelText("Tür"), { target: { value: "NEAR_MISS" } });
    expect(navigation.replace).toHaveBeenCalledWith("/isg/degerlendirme?tur=NEAR_MISS", {
      scroll: false,
    });

    fireEvent.click(screen.getByText("Forklift yaya yolunda hızlı geçti"));
    expect(navigation.push).toHaveBeenCalledWith("/isg/degerlendirme/r2");
  });

  it("does not go back to the list when a search typed just before opening ends", () => {
    vi.useFakeTimers();
    try {
      renderWithApp(<ReviewQueue />);
      fireEvent.change(screen.getByLabelText("Açıklamada ara"), { target: { value: "pano" } });
      fireEvent.click(screen.getByText("BL-2026-000041"));
      vi.advanceTimersByTime(1_000);

      expect(navigation.push).toHaveBeenCalledWith("/isg/degerlendirme/r1");
      expect(navigation.replace).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("says when nothing is waiting", () => {
    api.searchReports.mockReturnValue({
      data: { data: { content: [], totalElements: 0 } },
      isPending: false,
      isError: false,
    });
    renderWithApp(<ReviewQueue />);

    expect(screen.getByText(/Değerlendirme bekleyen bildirim yok/)).toBeDefined();
  });

  it("does not say all is done when the list did not load", () => {
    const refetch = vi.fn();
    api.searchReports.mockReturnValue({ isPending: false, isError: true, refetch });
    renderWithApp(<ReviewQueue />);

    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.queryByText(/Değerlendirme bekleyen bildirim yok/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tekrar dene" }));
    expect(refetch).toHaveBeenCalled();
  });
});
