import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { labelsUrl, QrLabels } from "./qr-labels";

const api = vi.hoisted(() => ({ locations: vi.fn(), searchEquipment: vi.fn() }));
vi.mock("../organization/equipment/use-locations", () => ({ useLocations: api.locations }));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  useSearchEquipment: (params: unknown) => api.searchEquipment(params),
}));

const record = (id: string, name: string, more = {}) => ({
  id,
  name,
  active: true,
  qrCode: `QR-${id}`,
  ...more,
});
const equipment = (content: unknown[], totalPages = 1) => ({
  data: { data: { content, totalPages } },
  isPending: false,
  isError: false,
});
const box = (name: string | RegExp) => screen.getByRole<HTMLInputElement>("checkbox", { name });
const download = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Etiketleri indir (PDF)" });

beforeEach(() => {
  api.locations.mockReturnValue({
    bySite: [
      {
        site: { id: "s1", name: "Merkez" },
        locations: [
          record("b1", "Kaynak binası", { type: "BUILDING" }),
          record("r1", "Pano odası", { type: "ROOM", parentId: "b1" }),
          record("b2", "Eski depo", { type: "BUILDING", active: false }),
        ],
      },
    ],
    ready: true,
    failed: false,
  });
  api.searchEquipment.mockReturnValue(
    equipment([
      record("e1", "Ana pano", { locationId: "r1", code: "PNO-1" }),
      record("e2", "Eski kompresör", { active: false }),
    ]),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("QrLabels", () => {
  it("asks for the labels of the ticked areas and equipment", async () => {
    const fetched = vi.fn().mockResolvedValue(new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetched);
    renderWithApp(<QrLabels />);

    expect(download().disabled).toBe(true);
    fireEvent.click(box(/Kaynak binası/));
    fireEvent.click(box("Ana pano etiketini seç"));
    expect(screen.getByRole("status").textContent).toBe("2 etiket, 1 sayfa");
    fireEvent.click(download());

    expect((await screen.findByRole("alert")).textContent).toContain("Dosya hazırlanamadı");
    expect(fetched.mock.calls[0]?.[0]).toMatch(
      /\/admin\/qr-labels\.pdf\?locationIds=b1&equipmentIds=e1$/,
    );
  });

  it("ticks a whole site and shows when only a part of it is ticked", () => {
    renderWithApp(<QrLabels />);

    const site = box(/Merkez: tüm alanlar/);
    fireEvent.click(box(/Pano odası/));
    expect(site.indeterminate).toBe(true);
    fireEvent.click(site);
    expect(site.checked).toBe(true);
    expect(box(/Kaynak binası/).checked).toBe(true);
    fireEvent.click(site);
    expect(screen.getByRole("status").textContent).toBe("Henüz seçim yapılmadı.");
  });

  it("leaves out records that are not in use", () => {
    renderWithApp(<QrLabels />);

    expect(screen.queryByText("Eski depo")).toBeNull();
    expect(box("Eski kompresör etiketini seç").disabled).toBe(true);
    fireEvent.click(box("Sayfadaki ekipmanların hepsini seç"));
    expect(screen.getByRole("status").textContent).toBe("1 etiket, 1 sayfa");
  });

  it("stops at the number of labels one file can hold", () => {
    const many = Array.from({ length: 241 }, (_, i) => record(`e${i}`, `Motor ${i}`));
    api.searchEquipment.mockReturnValue(equipment(many));
    renderWithApp(<QrLabels />);

    fireEvent.click(box("Sayfadaki ekipmanların hepsini seç"));
    expect(screen.getByRole("status").textContent).toContain("en fazla 240 etiket");
    expect(download().disabled).toBe(true);
    fireEvent.click(box("Motor 0 etiketini seç"));
    expect(screen.getByRole("status").textContent).toBe("240 etiket, 10 sayfa");
    expect(download().disabled).toBe(false);
  });
});

describe("labelsUrl", () => {
  it("names each list once, which keeps the address short enough for the server", () => {
    const ids = Array.from({ length: 240 }, () => crypto.randomUUID());
    expect(labelsUrl([], ids).length).toBeLessThan(9_000);
    expect(labelsUrl(["a", "b"], [])).toBe("/api/v1/admin/qr-labels.pdf?locationIds=a,b");
  });
});
