import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { periodStart } from "../map/map-data";
import { Dashboard } from "./dashboard";

const api = vi.hoisted(() => ({ summary: vi.fn(), trends: vi.fn(), units: vi.fn() }));
const loaded = (data: unknown) => ({ data: { data }, isPending: false, isError: false });
let permissions = ["analytics.read.all"];
let memberships: object[] = [];

vi.mock("@isg/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@isg/api-client")>();
  return {
    ...actual,
    useGetMe: () => loaded({ id: "me", permissions, units: memberships }),
    useGetDashboardSummary: (params: unknown) => api.summary(params),
    useGetDashboardTrends: (params: unknown) => api.trends(params),
    useListCatalogUnits: (options: { query: { enabled: boolean } }) =>
      options.query.enabled ? api.units() : { data: undefined },
  };
});

const summary = {
  open: 24,
  overdue: 5,
  opened: 48,
  resolved: 41,
  avgResponseMinutes: 95,
  avgResolutionMinutes: 1700,
  onTimeRate: 0.83,
  distributions: {
    byUnit: [
      { key: "u1", label: "Elektrik Bakım", count: 14 },
      { key: "u2", label: "Yangın ve Acil Durum", count: 9 },
    ],
    byLocation: [{ key: "l1", label: "Teknopark", count: 7 }],
    byCategory: [],
  },
};

beforeAll(() => {
  // Recharts measures its box with ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
beforeEach(() => {
  permissions = ["analytics.read.all"];
  memberships = [];
  api.summary.mockReturnValue(loaded(summary));
  api.trends.mockReturnValue(
    loaded({
      interval: "DAY",
      points: [
        { start: "2026-12-10T21:00:00Z", reported: 4, opened: 3, resolved: 2 },
        { start: "2026-12-11T21:00:00Z", reported: 6, opened: 5, resolved: 4 },
      ],
    }),
  );
  api.units.mockReturnValue(
    loaded([
      { id: "u1", name: "Elektrik Bakım" },
      { id: "u2", name: "Yangın ve Acil Durum" },
    ]),
  );
});
afterEach(cleanup);

const tile = (label: string) => screen.getByText(label).closest("li")!;

describe("Dashboard", () => {
  it("shows the key figures of the period", () => {
    renderWithApp(<Dashboard />);
    expect(within(tile("Açık iş")).getByText("24")).toBeTruthy();
    expect(within(tile("Geciken iş")).getByText("5")).toBeTruthy();
    expect(within(tile("Ort. müdahale")).getByText("1 sa 35 dk")).toBeTruthy();
    expect(within(tile("Ort. çözüm")).getByText("1 gün 4 sa")).toBeTruthy();
    expect(within(tile("Termine uyum")).getByText("%83")).toBeTruthy();
  });

  it("shows a dash while nothing was resolved", () => {
    api.summary.mockReturnValue(
      loaded({ ...summary, onTimeRate: null, avgResolutionMinutes: null }),
    );
    renderWithApp(<Dashboard />);
    expect(within(tile("Termine uyum")).getByText("—")).toBeTruthy();
    expect(within(tile("Ort. çözüm")).getByText("—")).toBeTruthy();
  });

  it("asks for the chosen period and unit, with points that suit the period", () => {
    renderWithApp(<Dashboard />);
    expect(api.summary).toHaveBeenLastCalledWith({ from: periodStart(30), unitId: undefined });
    expect(api.trends).toHaveBeenLastCalledWith({
      from: periodStart(30),
      unitId: undefined,
      interval: "DAY",
    });

    fireEvent.change(screen.getByLabelText("Dönem"), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText("Birim"), { target: { value: "u2" } });
    expect(api.summary).toHaveBeenLastCalledWith({ from: periodStart(90), unitId: "u2" });
    expect(api.trends).toHaveBeenLastCalledWith({
      from: periodStart(90),
      unitId: "u2",
      interval: "WEEK",
    });
  });

  it("offers the work orders of the period as an Excel file", () => {
    renderWithApp(<Dashboard />);
    const button = screen.getByRole("button", { name: "Excel indir" });
    expect((button as HTMLButtonElement).disabled).toBe(false);
  });

  it("puts every charted value in a table too", () => {
    renderWithApp(<Dashboard />);
    const units = screen.getByRole("table", { name: "Birime göre" });
    expect(within(units).getByText("Elektrik Bakım")).toBeTruthy();
    expect(within(units).getByText("14")).toBeTruthy();
    const trend = screen.getByRole("table", { name: "Bildirim ve iş emri eğilimi" });
    expect(within(trend).getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText("Bu dönemde gösterilecek veri yok.")).toBeTruthy();
  });

  it("offers a unit manager the units they manage, not the whole catalogue", () => {
    permissions = ["analytics.read.unit"];
    memberships = [
      { unitId: "u2", unitName: "Yangın ve Acil Durum", memberRole: "MANAGER" },
      { unitId: "u1", unitName: "Elektrik Bakım", memberRole: "MANAGER" },
      { unitId: "u3", unitName: "Bilgi İşlem", memberRole: "STAFF" },
    ];
    renderWithApp(<Dashboard />);
    const select = screen.getByLabelText("Birim");
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Sorumlu olduğum tüm birimler", "Elektrik Bakım", "Yangın ve Acil Durum"]);
    expect(api.units).not.toHaveBeenCalled();
    expect(screen.getByRole("table", { name: "Birime göre" })).toBeTruthy();

    fireEvent.change(select, { target: { value: "u1" } });
    expect(api.summary).toHaveBeenLastCalledWith({ from: periodStart(30), unitId: "u1" });
  });

  it("names the only unit of a manager and leaves out the breakdown by unit", () => {
    permissions = ["analytics.read.unit"];
    memberships = [{ unitId: "u1", unitName: "Elektrik Bakım", memberRole: "MANAGER" }];
    renderWithApp(<Dashboard />);
    expect(screen.queryByLabelText("Birim")).toBeNull();
    expect(screen.getByText("Birim: Elektrik Bakım")).toBeTruthy();
    expect(screen.queryByRole("table", { name: "Birime göre" })).toBeNull();
    expect(screen.getByRole("table", { name: "Alana göre" })).toBeTruthy();
  });
});
