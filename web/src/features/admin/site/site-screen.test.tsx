import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import type { Polygon } from "./outline";
import { SiteScreen } from "./site-screen";

const DRAWN: Polygon = [
  [
    [37, 37],
    [38, 37],
    [38, 38],
    [37, 37],
  ],
];
type MapProps = {
  drawing: boolean;
  polygons: readonly Polygon[];
  onOutline: (polygons: Polygon[]) => void;
  onPick: (id: string) => void;
};
// jsdom has no WebGL: this stands in for the map and "draws" when it is tapped.
vi.mock("next/dynamic", () => ({
  default: () =>
    function FakeMap({ drawing, polygons, onOutline, onPick }: MapProps) {
      return (
        <button onClick={() => (drawing ? onOutline([...polygons, DRAWN]) : onPick("bina"))}>
          harita {polygons.length}
        </button>
      );
    },
}));

const api = vi.hoisted(() => ({
  useListSites: vi.fn(),
  useGetLocationTree: vi.fn(),
  createSite: vi.fn(),
  updateSite: vi.fn(),
  createLocation: vi.fn(),
  updateLocation: vi.fn(),
}));
vi.mock("@isg/api-client", async (original) => ({
  ...(await original<typeof import("@isg/api-client")>()),
  ...api,
}));

const site = {
  id: "s1",
  code: "FAB",
  name: "Fabrika",
  active: true,
  version: 2,
  boundary: { type: "MultiPolygon", coordinates: [DRAWN] },
};
const building = {
  id: "bina",
  siteId: "s1",
  code: "B1",
  name: "Bina 1",
  type: "BUILDING",
  active: true,
  version: 5,
  area: { type: "Polygon", coordinates: DRAWN },
};
const answer = (data: unknown[]) => ({ data: { data }, isPending: false, isError: false });
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  api.useListSites.mockReturnValue(answer([site]));
  api.useGetLocationTree.mockReturnValue(answer([building]));
});
afterEach(cleanup);

describe("SiteScreen", () => {
  it("draws a floor under its building and saves it", async () => {
    api.createLocation.mockResolvedValue({ data: {} });
    renderWithApp(<SiteScreen />);
    press("Bina 1 altına ekle");
    expect(screen.getByLabelText<HTMLSelectElement>(/^Tür$/).value).toBe("FLOOR");
    type(/^Kod$/, "B1-K1");
    type(/^Ad$/, "Zemin kat");

    press("Haritada çiz");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Oluştur" }).disabled).toBe(true);
    press(/^harita/);
    press("Oluştur");
    await waitFor(() =>
      expect(api.createLocation).toHaveBeenCalledWith({
        siteId: "s1",
        parentId: "bina",
        code: "B1-K1",
        name: "Zemin kat",
        type: "FLOOR",
        area: { type: "Polygon", coordinates: DRAWN },
      }),
    );
  });

  it("opens the building tapped on the map and keeps its shape when only the name changes", async () => {
    api.updateLocation.mockResolvedValue({ data: {} });
    renderWithApp(<SiteScreen />);
    press(/^harita/);
    type(/^Ad$/, "A Blok");
    press("Kaydet");
    await waitFor(() =>
      expect(api.updateLocation).toHaveBeenCalledWith(
        "bina",
        {
          name: "A Blok",
          type: "BUILDING",
          area: { type: "Polygon", coordinates: DRAWN },
        },
        { headers: { "If-Match": '"5"' } },
      ),
    );
  });

  it("adds a second part to the site boundary", async () => {
    api.updateSite.mockResolvedValue({ data: {} });
    renderWithApp(<SiteScreen />);
    press("Tesisi düzenle");
    press("Parça ekle");
    press(/^harita/);
    press("Kaydet");
    await waitFor(() =>
      expect(api.updateSite).toHaveBeenCalledWith(
        "s1",
        {
          name: "Fabrika",
          address: undefined,
          boundary: { type: "MultiPolygon", coordinates: [DRAWN, DRAWN] },
        },
        { headers: { "If-Match": '"2"' } },
      ),
    );
  });

  it("starts with the first site on an empty installation", () => {
    api.useListSites.mockReturnValue(answer([]));
    api.useGetLocationTree.mockReturnValue({ isPending: true, isError: false });
    renderWithApp(<SiteScreen />);
    press("Yeni tesis");
    expect(screen.getByRole("heading", { name: "Yeni tesis" })).toBeTruthy();
  });

  it("goes back to the list without saving", () => {
    renderWithApp(<SiteScreen />);
    for (const [open, leave] of [
      ["Yeni alan", "Vazgeç"],
      ["Bina 1 kaydını aç", "Geri"],
    ]) {
      press(open);
      expect(screen.queryByRole("heading", { name: "Alanlar" })).toBeNull();
      press(leave);
      expect(screen.getByRole("heading", { name: "Alanlar" })).toBeTruthy();
    }
  });
});
