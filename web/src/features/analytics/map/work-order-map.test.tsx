import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import type { MapPin } from "./map-data";
import { WorkOrderMap } from "./work-order-map";

vi.mock("next/dynamic", () => ({
  default: () =>
    function FakeMap({ pins, onSelect }: { pins: MapPin[]; onSelect: (id: string) => void }) {
      return (
        <div data-testid="map">
          {pins.map((pin) => (
            <button key={pin.id} type="button" onClick={() => onSelect(pin.id)}>
              {`pin ${pin.woNo}`}
            </button>
          ))}
        </div>
      );
    },
}));

const api = vi.hoisted(() => ({ getWorkOrderMap: vi.fn() }));
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useListCatalogSites: () => loaded([]),
    useListCatalogAreas: () => loaded([]),
    useGetWorkOrderMap: (params: unknown) => api.getWorkOrderMap(params),
  };
});

const pin = (id: string, title: string, extra: object = {}) => ({
  type: "Feature",
  geometry: { type: "Point", coordinates: [29.43, 40.8] },
  properties: {
    id,
    woNo: `IE-2026-00000${id}`,
    title,
    status: "IN_PROGRESS",
    priority: "P1",
    unitName: "Elektrik Bakım",
    resolutionDueAt: "2026-12-10T09:00:00Z",
    ...extra,
  },
});

beforeEach(() => {
  api.getWorkOrderMap.mockReturnValue(
    loaded({
      type: "FeatureCollection",
      truncated: false,
      features: [
        pin("1", "Pano kapağı açık", { overdue: true }),
        pin("2", "Kaçak akım rölesi", { status: "OPEN", priority: "P3" }),
      ],
    }),
  );
});
afterEach(cleanup);

describe("WorkOrderMap", () => {
  it("lists the pins and shows a summary card for the one picked", () => {
    renderWithApp(<WorkOrderMap />);
    expect(screen.getByText("Haritada 2 iş")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Pano kapağı açık/ }));
    const card = screen.getByRole("region", { name: "Pano kapağı açık" });
    expect(within(card).getByText("IE-2026-000001")).toBeTruthy();
    expect(within(card).getByText("Çalışılıyor")).toBeTruthy();
    expect(within(card).getByText("Elektrik Bakım")).toBeTruthy();
    expect(within(card).getByText(/Termin geçti/)).toBeTruthy();

    fireEvent.click(within(card).getByRole("button", { name: "Kartı kapat" }));
    expect(screen.queryByRole("region", { name: "Pano kapağı açık" })).toBeNull();
  });

  it("opens the card from a tap on the map too", () => {
    renderWithApp(<WorkOrderMap />);
    fireEvent.click(screen.getByRole("button", { name: "pin IE-2026-000002" }));
    const card = screen.getByRole("region", { name: "Kaçak akım rölesi" });
    expect(within(card).getByText(/Çözüm termini/)).toBeTruthy();
  });

  it("asks the API for the chosen status and priority", () => {
    renderWithApp(<WorkOrderMap />);
    expect(api.getWorkOrderMap).toHaveBeenLastCalledWith({
      status: undefined,
      priority: undefined,
    });

    fireEvent.change(screen.getByLabelText("Durum"), { target: { value: "ON_HOLD" } });
    fireEvent.change(screen.getByLabelText("Öncelik"), { target: { value: "P1" } });
    expect(api.getWorkOrderMap).toHaveBeenLastCalledWith({ status: "ON_HOLD", priority: "P1" });
  });

  it("warns when the API cut the list short", () => {
    api.getWorkOrderMap.mockReturnValue(
      loaded({ type: "FeatureCollection", truncated: true, features: [pin("1", "Pano")] }),
    );
    renderWithApp(<WorkOrderMap />);
    expect(screen.getByRole("status").textContent).toContain("ilk 1 tanesi");
  });
});
