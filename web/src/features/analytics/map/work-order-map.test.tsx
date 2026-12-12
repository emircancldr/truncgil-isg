import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import type { MapPin } from "./map-data";
import { periodStart } from "./map-data";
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

const api = vi.hoisted(() => ({ getWorkOrderMap: vi.fn(), getHeatmap: vi.fn() }));
let permissions = ["analytics.read.unit"];
let memberships: object[] = [];
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useListCatalogSites: () => loaded([]),
    useListCatalogAreas: () => loaded([]),
    useGetWorkOrderMap: (params: unknown) => api.getWorkOrderMap(params),
    useGetMe: () => loaded({ id: "me", permissions, units: memberships }),
    useListCatalogUnits: (options: { query: { enabled: boolean } }) =>
      options.query.enabled
        ? loaded([
            { id: "u1", name: "Elektrik Bakım" },
            { id: "u2", name: "Yangın ve Acil Durum" },
          ])
        : { data: undefined },
    useGetReportHeatmap: (params: unknown, options: { query: { enabled: boolean } }) =>
      options.query.enabled
        ? api.getHeatmap(params)
        : { data: undefined, isPending: true, isError: false },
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
  permissions = ["analytics.read.unit"];
  memberships = [
    { unitId: "u1", unitName: "Elektrik Bakım", memberRole: "MANAGER" },
    { unitId: "u2", unitName: "Yangın ve Acil Durum", memberRole: "MANAGER" },
  ];
  api.getHeatmap.mockReturnValue(
    loaded({
      type: "FeatureCollection",
      truncated: false,
      features: [
        { geometry: { coordinates: [37.3074, 37.0276] }, properties: { weight: 4 } },
        { geometry: { coordinates: [37.312, 37.036] }, properties: { weight: 2 } },
      ],
    }),
  );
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
    expect(within(card).getByRole("button", { name: "Kapanış formu (PDF)" })).toBeTruthy();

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
      unitId: undefined,
    });

    fireEvent.change(screen.getByLabelText("Durum"), { target: { value: "ON_HOLD" } });
    fireEvent.change(screen.getByLabelText("Öncelik"), { target: { value: "P1" } });
    fireEvent.change(screen.getByLabelText("Birim"), { target: { value: "u2" } });
    expect(api.getWorkOrderMap).toHaveBeenLastCalledWith({
      status: "ON_HOLD",
      priority: "P1",
      unitId: "u2",
    });
  });

  it("warns when the API cut the list short", () => {
    api.getWorkOrderMap.mockReturnValue(
      loaded({ type: "FeatureCollection", truncated: true, features: [pin("1", "Pano")] }),
    );
    renderWithApp(<WorkOrderMap />);
    expect(screen.getByRole("status").textContent).toContain("ilk 1 tanesi");
  });

  it("gives a unit manager the density of their own units", () => {
    renderWithApp(<WorkOrderMap />);
    fireEvent.click(screen.getByRole("button", { name: "Yoğunluk katmanı" }));
    expect(api.getHeatmap).toHaveBeenLastCalledWith({ from: periodStart(30), unitId: undefined });

    fireEvent.change(screen.getByLabelText("Birim"), { target: { value: "u1" } });
    expect(api.getHeatmap).toHaveBeenLastCalledWith({ from: periodStart(30), unitId: "u1" });
    expect(api.getWorkOrderMap).toHaveBeenLastCalledWith(expect.objectContaining({ unitId: "u1" }));
  });

  it("names the only unit of a manager instead of offering a choice", () => {
    memberships = [{ unitId: "u1", unitName: "Elektrik Bakım", memberRole: "MANAGER" }];
    renderWithApp(<WorkOrderMap />);
    expect(screen.queryByLabelText("Birim")).toBeNull();
    expect(screen.getByText("Birim: Elektrik Bakım")).toBeTruthy();
  });

  it("lays the report density of the chosen period under the pins", () => {
    permissions = ["analytics.read.all"];
    renderWithApp(<WorkOrderMap />);
    const toggle = screen.getByRole("button", { name: "Yoğunluk katmanı" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(api.getHeatmap).not.toHaveBeenCalled();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(api.getHeatmap).toHaveBeenLastCalledWith({ from: periodStart(30), unitId: undefined });
    expect(screen.getByText("Bu dönemde 6 bildirim")).toBeTruthy();
    expect(screen.getByText("Bildirim yoğunluğu")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Dönem"), { target: { value: "90" } });
    expect(api.getHeatmap).toHaveBeenLastCalledWith({ from: periodStart(90), unitId: undefined });

    fireEvent.click(toggle);
    expect(screen.queryByLabelText("Dönem")).toBeNull();
    expect(screen.queryByText("Bildirim yoğunluğu")).toBeNull();
  });
});
