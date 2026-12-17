import type { CatalogArea, CatalogSite } from "@isg/api-client";
import type { LngLat } from "@isg/api-client/report";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithApp } from "@/features/isg/test-utils";

import { StepWhere } from "./step-where";

type MapProps = {
  onChange: (p: LngLat) => void;
  isAllowed: (p: LngLat) => boolean;
  onRejected: () => void;
};

/** Two buttons stand in for taps on the map: one on the campus, one off it. */
vi.mock("next/dynamic", () => ({
  default: () =>
    function FakeMap({ onChange, isAllowed, onRejected }: MapProps) {
      const tap = (p: LngLat) => (isAllowed(p) ? onChange(p) : onRejected());
      return (
        <div>
          <button type="button" onClick={() => tap([37.3074, 37.0276])}>
            tap on campus
          </button>
          <button type="button" onClick={() => tap([37.4, 37.1])}>
            tap off campus
          </button>
        </div>
      );
    },
}));

const box = (west: number, south: number, east: number, north: number) => [
  [west, south],
  [east, south],
  [east, north],
  [west, north],
  [west, south],
];
const campus: CatalogSite = {
  id: "gaun",
  boundary: { type: "MultiPolygon", coordinates: [[box(37.3, 37.02, 37.32, 37.045)]] },
  center: { type: "Point", coordinates: [37.311, 37.035] },
};
const teknopark: CatalogArea = {
  name: "Teknopark",
  depth: 1,
  area: { type: "Polygon", coordinates: [box(37.3072, 37.0273, 37.3076, 37.0279)] },
};

function renderStep(props: Partial<ComponentProps<typeof StepWhere>> = {}) {
  const onPosition = vi.fn();
  renderWithApp(
    <StepWhere
      sites={[campus]}
      areas={[teknopark]}
      position={[37.3074, 37.0276]}
      outsideFix={false}
      onPosition={onPosition}
      locating={false}
      gpsProblem={null}
      onLocate={vi.fn()}
      qrResolving={false}
      qrError={null}
      onScan={vi.fn()}
      onClearQr={vi.fn()}
      note=""
      onNote={vi.fn()}
      {...props}
    />,
  );
  return onPosition;
}

afterEach(cleanup);

describe("StepWhere", () => {
  it("names the building under the pin", () => {
    renderStep();
    expect(screen.getByText("Alan: Teknopark")).toBeTruthy();
  });

  it("says so when the pin is on open ground", () => {
    renderStep({ position: [37.31, 37.04] });
    expect(screen.getByText(/bina üzerinde değil/)).toBeTruthy();
  });

  it("refuses a pin off the campus and accepts one on it", () => {
    const onPosition = renderStep();
    fireEvent.click(screen.getByRole("button", { name: "tap off campus" }));
    expect(screen.getByRole("alert").textContent).toContain("dışına bırakılamaz");
    expect(onPosition).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "tap on campus" }));
    expect(onPosition).toHaveBeenCalledWith([37.3074, 37.0276], "map");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("asks to move the pin when the GPS fix was off the campus", () => {
    renderStep({ outsideFix: true });
    expect(screen.getByText("Tesis dışındasınız, pini arızanın yerine taşıyın.")).toBeTruthy();
  });

  it("asks to correct a loose GPS fix by hand", () => {
    renderStep({ accuracy: 80 });
    expect(screen.getByText(/GPS doğruluğu düşük \(±80 m\); konumu pinle düzeltin/)).toBeTruthy();
  });

  it("shows a tight fix as a plain note", () => {
    renderStep({ accuracy: 12 });
    expect(screen.getByText("GPS doğruluğu ±12 m")).toBeTruthy();
  });
});
