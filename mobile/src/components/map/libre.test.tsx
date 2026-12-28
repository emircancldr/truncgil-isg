import { fireEvent, render, screen } from "@testing-library/react-native";

import { WorkMapCanvas } from "@/features/isg/work-map-canvas.android";
import { LocationMap } from "@/features/report/components/location-map.android";

import { flatBounds, shapesOf } from "./libre";

// Tests run as iOS; these screens are the Android ones, with the Android shapes.
jest.mock("@/components/site-shapes", () => jest.requireActual("@/components/site-shapes.android"));

type MockPress = { onPress?: (event: unknown) => void; children?: React.ReactNode };

jest.mock("@maplibre/maplibre-react-native", () => {
  const { Pressable, View } = jest.requireActual("react-native");
  return {
    Map: ({ onPress, children }: MockPress) => (
      <Pressable
        testID="map"
        onPress={() => onPress?.({ nativeEvent: { lngLat: [37.312, 37.037] } })}
      >
        {children}
      </Pressable>
    ),
    Camera: () => null,
    GeoJSONSource: () => null,
    Layer: () => null,
    Marker: ({ onPress, children }: MockPress) => (
      <Pressable testID="marker" onPress={() => onPress?.({})}>
        <View>{children}</View>
      </Pressable>
    ),
  };
});

const square = [
  [
    [37.3, 37.0],
    [37.4, 37.0],
    [37.4, 37.1],
    [37.3, 37.0],
  ],
];

describe("shapesOf", () => {
  it("collects site boundaries and buildings, skipping those without a shape", () => {
    const shapes = shapesOf(
      [{ id: "s", boundary: { type: "MultiPolygon", coordinates: [square] } }, { id: "empty" }],
      [{ id: "a", area: { type: "Polygon", coordinates: square } }],
    );
    expect(shapes.features.map((f) => [f.properties?.kind, f.geometry.type])).toEqual([
      ["site", "MultiPolygon"],
      ["area", "Polygon"],
    ]);
  });

  it("writes bounds the way MapLibre takes them", () => {
    expect(
      flatBounds([
        [37.3, 37.0],
        [37.4, 37.1],
      ]),
    ).toEqual([37.3, 37.0, 37.4, 37.1]);
  });
});

describe("LocationMap on Android", () => {
  const props = { sites: [], areas: [], overview: false, locating: false, onLocate: jest.fn() };

  it("puts the pin where the map is tapped", async () => {
    const onMove = jest.fn(() => true);
    await render(<LocationMap {...props} pin={null} onMove={onMove} />);
    expect(screen.queryByTestId("marker")).toBeNull();
    await fireEvent.press(screen.getByTestId("map"));
    expect(onMove).toHaveBeenCalledWith([37.312, 37.037]);
  });

  it("shows the pin it is given", async () => {
    await render(<LocationMap {...props} pin={[37.31, 37.03]} onMove={jest.fn()} />);
    expect(screen.getByTestId("marker")).toBeOnTheScreen();
  });
});

describe("WorkMapCanvas on Android", () => {
  const pin = { id: "w1", woNo: "IE-1", title: "Pano", position: [37.3, 37.0] as [number, number] };
  const canvas = (onSelect: jest.Mock) => (
    <WorkMapCanvas
      label="Harita"
      sites={[]}
      areas={[]}
      bounds={null}
      pins={[pin]}
      selectedId={null}
      onSelect={onSelect}
      top={0}
    />
  );

  it("selects a pin, and clears the choice on a later tap on the map", async () => {
    const onSelect = jest.fn();
    const now = jest.spyOn(Date, "now").mockReturnValue(1_000);
    await render(canvas(onSelect));

    await fireEvent.press(screen.getByLabelText("IE-1: Pano"));
    expect(onSelect).toHaveBeenLastCalledWith("w1");
    // The same tap reaching the map does not take the choice back.
    await fireEvent.press(screen.getByTestId("map"));
    expect(onSelect).toHaveBeenCalledTimes(1);

    now.mockReturnValue(5_000);
    await fireEvent.press(screen.getByTestId("map"));
    expect(onSelect).toHaveBeenLastCalledWith(null);
    now.mockRestore();
  });
});
