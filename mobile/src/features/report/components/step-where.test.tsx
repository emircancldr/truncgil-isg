import type { CatalogArea, CatalogSite } from "@isg/api-client";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { tr } from "@/messages/tr";

import type { Place } from "../place/use-place";
import { StepWhere } from "./step-where";

jest.mock("react-native-maps", () => {
  const { View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ children, onPress }: { children: unknown; onPress: unknown }) => (
      <View testID="map" onPress={onPress}>
        {children}
      </View>
    ),
    Marker: (props: object) => <View testID="pin" {...props} />,
    Polygon: (props: object) => <View testID="polygon" {...props} />,
  };
});

const t = tr.report.where;
const ring = [
  [37.3, 37.0],
  [37.4, 37.0],
  [37.4, 37.1],
  [37.3, 37.1],
  [37.3, 37.0],
];
const sites: CatalogSite[] = [
  { id: "s", boundary: { type: "MultiPolygon", coordinates: [[ring]] } },
];
const areas: CatalogArea[] = [
  { id: "a", name: "Teknopark", area: { type: "Polygon", coordinates: [ring] } },
];
const place = (patch: Partial<Place> = {}): Place => ({
  pin: [37.35, 37.05],
  outside: false,
  accuracy: undefined,
  locating: false,
  gpsProblem: null,
  refused: false,
  locate: jest.fn(),
  start: jest.fn(),
  move: jest.fn(() => true),
  pinAt: jest.fn(),
  ...patch,
});
const step = (value: Place) => (
  <StepWhere sites={sites} areas={areas} place={value} note="" onNote={jest.fn()} />
);

it("draws the site, names the building under the pin and starts the GPS", async () => {
  const value = place({ accuracy: 8 });
  await render(step(value));

  expect(screen.getAllByTestId("polygon")).toHaveLength(2);
  expect(screen.getByText("Teknopark")).toBeOnTheScreen();
  expect(screen.getByText(/±8 m/)).toBeOnTheScreen();
  expect(value.start).toHaveBeenCalledTimes(1);
});

it("moves the pin to the tapped point and locates on request", async () => {
  const value = place();
  await render(step(value));

  await fireEvent.press(screen.getByTestId("map"), {
    nativeEvent: { action: "press", coordinate: { latitude: 37.02, longitude: 37.31 } },
  });
  expect(value.move).toHaveBeenCalledWith([37.31, 37.02]);

  await fireEvent.press(screen.getByRole("button", { name: t.locate }));
  expect(value.locate).toHaveBeenCalled();
});

it("tells what is wrong with the place", async () => {
  await render(step(place({ outside: true, refused: true, gpsProblem: "denied", accuracy: 80 })));

  expect(screen.getByText(t.refused)).toBeOnTheScreen();
  expect(screen.getByText(t.outside)).toBeOnTheScreen();
  expect(screen.getByText(t.gpsDenied)).toBeOnTheScreen();
  expect(screen.getByText(t.looseFix(80))).toBeOnTheScreen();
});
