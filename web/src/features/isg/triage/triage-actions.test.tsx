import { ApiError } from "@isg/api-client";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "../test-utils";

import { TriageActions } from "./triage-actions";

const api = vi.hoisted(() => ({
  convertReport: vi.fn(),
  linkReport: vi.fn(),
  rejectReport: vi.fn(),
  searchWorkOrders: vi.fn(),
}));
const loaded = (data: unknown) => ({ data: { data }, isPending: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    convertReport: api.convertReport,
    linkReport: api.linkReport,
    rejectReport: api.rejectReport,
    useSearchWorkOrders: (params: unknown) => api.searchWorkOrders(params),
    useListCatalogCategories: () =>
      loaded([
        { id: "elec", name: "Elektrik", defaultUnitId: "u-maint", defaultPriority: "P2" },
        { id: "cable", parentId: "elec", name: "Açık kablo", defaultPriority: "P1" },
      ]),
    useListCatalogUnits: () =>
      loaded([
        { id: "u-maint", name: "Bakım" },
        { id: "u-build", name: "Yapı İşleri" },
      ]),
    useListSlaPolicies: () =>
      loaded([
        { priority: "P1", responseMinutes: 60, resolutionMinutes: 480 },
        { priority: "P2", responseMinutes: 240, resolutionMinutes: 2880 },
        { priority: "P3", responseMinutes: 1440, resolutionMinutes: 10080 },
      ]),
  };
});

const report = {
  id: "r1",
  description: "Pano kapağı açık. Kablolar görünüyor.",
  categoryId: "cable",
  version: 2,
};
const ETAG = { headers: { "If-Match": '"2"' } };

beforeEach(() => {
  api.searchWorkOrders.mockReturnValue(
    loaded({
      content: [
        {
          id: "w1",
          woNo: "IE-2026-000007",
          title: "Pano kablosu",
          priority: "P2",
          status: "ASSIGNED",
        },
      ],
    }),
  );
  for (const send of [api.convertReport, api.linkReport, api.rejectReport]) {
    send.mockResolvedValue({ data: {} });
  }
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("convert", () => {
  it("follows the category: its unit, its P1 and the due dates P1 gives", () => {
    renderWithApp(<TriageActions report={report} />);

    expect((screen.getByLabelText("İş emri başlığı") as HTMLInputElement).value).toBe(
      "Pano kapağı açık",
    );
    expect((screen.getByLabelText("Sorumlu birim") as HTMLSelectElement).value).toBe("u-maint");
    expect((screen.getByRole("radio", { name: /P1/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/Müdahale: .*\(1 saat\)/)).toBeDefined();
    expect(screen.getByText(/Çözüm: .*\(8 saat\)/)).toBeDefined();
  });

  it("asks for the interim measure of a P1 before sending", async () => {
    renderWithApp(<TriageActions report={report} />);

    fireEvent.click(screen.getByRole("button", { name: "İş emri aç" }));
    expect(screen.getByText("Kritik (P1) işte geçici önlemi yazmalısınız.")).toBeDefined();
    expect(api.convertReport).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Geçici önlem/), {
      target: { value: "Alan şeritle kapatıldı." },
    });
    fireEvent.click(screen.getByRole("button", { name: "İş emri aç" }));

    await waitFor(() =>
      expect(api.convertReport).toHaveBeenCalledWith(
        "r1",
        {
          title: "Pano kapağı açık",
          unitId: "u-maint",
          priority: "P1",
          categoryId: "cable",
          interimMeasure: "Alan şeritle kapatıldı.",
        },
        ETAG,
      ),
    );
  });

  it("keeps the specialist's own choice and explains a conflict", async () => {
    api.convertReport.mockRejectedValue(
      new ApiError(409, { status: 409, code: "VERSION_CONFLICT" }),
    );
    renderWithApp(<TriageActions report={report} />);

    fireEvent.change(screen.getByLabelText("Sorumlu birim"), { target: { value: "u-build" } });
    fireEvent.click(screen.getByRole("radio", { name: /P3/ }));
    fireEvent.click(screen.getByRole("button", { name: "İş emri aç" }));

    expect(await screen.findByText(/başka biri tarafından değiştirildi/)).toBeDefined();
    expect(api.convertReport).toHaveBeenCalledWith(
      "r1",
      expect.objectContaining({ unitId: "u-build", priority: "P3" }),
      ETAG,
    );
  });
});

describe("link", () => {
  it("searches open work orders and links the chosen one", async () => {
    renderWithApp(<TriageActions report={report} />);
    fireEvent.click(screen.getByRole("radio", { name: "Bağla" }));

    expect(api.searchWorkOrders).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: expect.not.arrayContaining(["CLOSED", "CANCELLED"]) }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Seçilen işe bağla" }));
    expect(screen.getByText("Bağlamak için bir iş emri seçin.")).toBeDefined();

    fireEvent.click(screen.getByRole("radio", { name: /IE-2026-000007/ }));
    fireEvent.click(screen.getByRole("button", { name: "Seçilen işe bağla" }));

    await waitFor(() =>
      expect(api.linkReport).toHaveBeenCalledWith("r1", { workOrderId: "w1" }, ETAG),
    );
  });
});

describe("reject", () => {
  it("needs a reason for the reporter", async () => {
    renderWithApp(<TriageActions report={report} />);
    fireEvent.click(screen.getByRole("radio", { name: "Reddet" }));

    fireEvent.click(screen.getByRole("button", { name: "Bildirimi reddet" }));
    expect(screen.getByText("Gerekçe yazmadan reddedemezsiniz.")).toBeDefined();
    expect(api.rejectReport).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Ret gerekçesi"), {
      target: { value: "  Alan tesis dışında.  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bildirimi reddet" }));

    await waitFor(() =>
      expect(api.rejectReport).toHaveBeenCalledWith("r1", { reason: "Alan tesis dışında." }, ETAG),
    );
  });
});
