import type { CatalogSite } from "@isg/api-client";
import { act, renderHook } from "@testing-library/react-native";

import { usePlace } from "./use-place";

const mockPermission = jest.fn();
const mockPosition = jest.fn();
jest.mock("expo-location", () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: () => mockPermission(),
  getCurrentPositionAsync: () => mockPosition(),
}));

const site: CatalogSite = {
  id: "plant",
  center: { type: "Point", coordinates: [37.35, 37.05] },
  boundary: {
    type: "MultiPolygon",
    coordinates: [
      [
        [
          [37.3, 37.0],
          [37.4, 37.0],
          [37.4, 37.1],
          [37.3, 37.1],
          [37.3, 37.0],
        ],
      ],
    ],
  },
};
const fix = (longitude: number, latitude: number, accuracy = 8) =>
  mockPosition.mockResolvedValue({ coords: { longitude, latitude, accuracy } });

beforeEach(() => {
  mockPermission.mockReset().mockResolvedValue({ granted: true });
  mockPosition.mockReset();
});

async function setup(sites: CatalogSite[] = [site]) {
  const { result, rerender } = await renderHook((props: CatalogSite[]) => usePlace(props), {
    initialProps: sites,
  });
  return { result, rerender };
}

it("puts the pin on a GPS fix inside the site and asks only once", async () => {
  fix(37.31, 37.02);
  const { result } = await setup();

  await act(async () => result.current.start());
  await act(async () => result.current.start());

  expect(result.current).toMatchObject({ pin: [37.31, 37.02], accuracy: 8, outside: false });
  expect(mockPosition).toHaveBeenCalledTimes(1);
});

it("waits at the centre when the fix is off the site, also if the sites load later", async () => {
  fix(29, 41);
  const { result, rerender } = await setup([]);
  await act(() => result.current.locate());
  expect(result.current).toMatchObject({ pin: [29, 41], outside: false });

  await rerender([site]);

  expect(result.current).toMatchObject({ pin: [37.35, 37.05], outside: true });
  expect(result.current.accuracy).toBeUndefined();
});

it("falls back to the centre without permission or a fix", async () => {
  mockPermission.mockResolvedValue({ granted: false });
  const { result } = await setup();
  await act(() => result.current.locate());
  expect(result.current).toMatchObject({ pin: [37.35, 37.05], gpsProblem: "denied" });

  mockPermission.mockResolvedValue({ granted: true });
  mockPosition.mockRejectedValue(new Error("Location services are off"));
  await act(() => result.current.locate());
  expect(result.current).toMatchObject({ gpsProblem: "failed", locating: false });
});

it("moves the pin by hand but never off the site", async () => {
  const { result } = await setup();

  await act(async () => expect(result.current.move([37.32, 37.03])).toBe(true));
  await act(async () => expect(result.current.move([29, 41])).toBe(false));

  expect(result.current).toMatchObject({ pin: [37.32, 37.03], refused: true });
});

it("keeps a pin from a label over a GPS fix that arrives later", async () => {
  let answer: (value: unknown) => void = () => undefined;
  mockPosition.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  const { result } = await setup();
  await act(async () => result.current.start());

  await act(async () => result.current.pinAt([37.33, 37.04]));
  await act(async () => answer({ coords: { longitude: 37.31, latitude: 37.02, accuracy: 8 } }));

  expect(result.current).toMatchObject({ pin: [37.33, 37.04], locating: false });
  expect(result.current.accuracy).toBeUndefined();
});
