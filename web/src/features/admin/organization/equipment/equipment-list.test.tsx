import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { allowDialogs, renderWithApp } from "@/features/isg/test-utils";

import { EquipmentList } from "./equipment-list";

const api = vi.hoisted(() => ({
  useSearchEquipment: vi.fn(),
  useListUnits: vi.fn(),
  createEquipment: vi.fn(),
  updateEquipment: vi.fn(),
}));
const locations = vi.hoisted(() => ({ useLocations: vi.fn() }));
vi.mock("./use-locations", () => locations);
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const press = {
  id: "e1",
  code: "PRS-01",
  name: "Pres",
  type: "Pres",
  criticality: "CRITICAL",
  locationId: "l2",
  unitId: "u1",
  active: true,
  version: 4,
};
const sites = [
  {
    site: { id: "s1", name: "Fabrika", active: true },
    locations: [
      { id: "l1", name: "Bina 1", active: true },
      { id: "l2", parentId: "l1", name: "Kat 1", active: true },
    ],
  },
];
const places = (bySite: unknown[]) =>
  locations.useLocations.mockReturnValue({ bySite, ready: true, failed: false });
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

allowDialogs();
beforeEach(() => {
  vi.clearAllMocks();
  places(sites);
  api.useListUnits.mockReturnValue({ data: { data: [{ id: "u1", name: "Bakım", active: true }] } });
  api.useSearchEquipment.mockReturnValue({
    data: { data: { content: [press], totalPages: 1 } },
    isPending: false,
    isError: false,
  });
});
afterEach(cleanup);

describe("EquipmentList", () => {
  it("shows where the equipment stands", () => {
    renderWithApp(<EquipmentList />);
    expect(screen.getByRole("cell", { name: "Kat 1" })).toBeTruthy();
    expect(screen.getByRole("cell", { name: "Kritik" })).toBeTruthy();
  });

  it("creates equipment only once a location is chosen", async () => {
    api.createEquipment.mockResolvedValue({ data: {} });
    renderWithApp(<EquipmentList />);
    click("Yeni ekipman");
    type(/^Kod$/, "KMP-1");
    type(/^Ad$/, "Kompresör");
    click("Oluştur");
    expect(screen.getByText("Ekipmanın bulunduğu alanı seçin.")).toBeTruthy();
    expect(api.createEquipment).not.toHaveBeenCalled();

    type(/^Bulunduğu alan$/, "l2");
    click("Oluştur");
    await waitFor(() =>
      expect(api.createEquipment).toHaveBeenCalledWith({
        code: "KMP-1",
        name: "Kompresör",
        type: undefined,
        criticality: "MEDIUM",
        unitId: undefined,
        locationId: "l2",
      }),
    );
  });

  it("says what to do first when there are no locations yet", () => {
    places([]);
    renderWithApp(<EquipmentList />);
    click("Yeni ekipman");
    expect(screen.getByText(/Önce Tesis haritası sayfasından/)).toBeTruthy();
  });

  it("saves changes against the version that was opened", async () => {
    api.updateEquipment.mockResolvedValue({ data: {} });
    renderWithApp(<EquipmentList />);
    click("Pres kaydını aç");
    type(/^Kritiklik$/, "HIGH");
    click("Kaydet");
    await waitFor(() =>
      expect(api.updateEquipment).toHaveBeenCalledWith(
        "e1",
        { name: "Pres", type: "Pres", criticality: "HIGH", unitId: "u1" },
        { headers: { "If-Match": '"4"' } },
      ),
    );
  });
});
