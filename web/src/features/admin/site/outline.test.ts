import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { boundsOf, useOutline, type Polygon } from "./outline";

const square = (x: number): Polygon => [
  [
    [x, 1],
    [x + 1, 1],
    [x + 1, 2],
    [x, 1],
  ],
];

describe("boundsOf", () => {
  it("surrounds every part, and is null without any", () => {
    expect(boundsOf([square(5), square(10)])).toEqual([
      [5, 1],
      [11, 2],
    ]);
    expect(boundsOf([])).toBeNull();
  });
});

describe("useOutline", () => {
  const saved = [square(1)];
  const start = () =>
    renderHook(({ key, shape }) => useOutline(key, shape), {
      initialProps: { key: "a", shape: saved },
    });

  it("keeps the shape when a drawing is given up", () => {
    const { result } = start();
    act(() => result.current.draw("replace"));
    expect(result.current.drawing).toBe("replace");
    act(() => result.current.cancel());
    expect(result.current).toMatchObject({ polygons: saved, drawing: null });
  });

  it("takes what the map drew and ends the drawing", () => {
    const { result } = start();
    act(() => result.current.draw("add"));
    act(() => result.current.update([...saved, square(3)]));
    expect(result.current.polygons).toHaveLength(2);
    expect(result.current.drawing).toBeNull();
  });

  it("starts again from the server's shape when the record or its version changes", () => {
    const { result, rerender } = start();
    act(() => result.current.remove());
    expect(result.current.polygons).toEqual([]);
    const newer = [square(7)];
    rerender({ key: "b", shape: newer });
    expect(result.current.polygons).toBe(newer);
  });
});
