import { fireEvent, render, screen } from "@testing-library/react-native";

import MapScreen from "@/app/(isg)/harita";
import { tr } from "@/messages/tr";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

jest.mock("react-native-maps", () => {
  const { Pressable, View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ children }: { children: unknown }) => <View>{children}</View>,
    Marker: ({ children, onPress }: { children: unknown; onPress: () => void }) => (
      <Pressable testID="pin" onPress={onPress}>
        {children}
      </Pressable>
    ),
    Polygon: () => null,
  };
});

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({ router: { navigate: (...a: unknown[]) => mockNavigate(...a) } }));

const mockMap = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  useGetWorkOrderMap: () => mockMap(),
  useListCatalogSites: () => ({ isPending: false, data: { data: [] } }),
  useListCatalogAreas: () => ({ data: { data: [] } }),
}));

const t = tr.isg.map;
const pin = (id: string, properties: object) => ({
  geometry: { type: "Point", coordinates: [37.3, 37.0] },
  properties: { id, ...properties },
});

beforeEach(() => {
  jest.clearAllMocks();
  mockMap.mockReturnValue({
    isPending: false,
    isError: false,
    data: {
      data: {
        features: [
          pin("w1", {
            woNo: "IE-2026-000001",
            title: "Pano kapağı",
            status: "IN_PROGRESS",
            priority: "P1",
            unitName: "Elektrik Bakım",
            overdue: true,
          }),
          pin("w2", { woNo: "IE-2026-000002", title: "Korkuluk", status: "RESOLVED" }),
        ],
      },
    },
  });
});

it("shows a summary of the tapped pin and opens the work order", async () => {
  await render(<MapScreen />);
  expect(screen.getByText(t.count(2))).toBeOnTheScreen();

  await fireEvent.press(
    screen.getByRole("button", { name: `IE-2026-000001: Pano kapağı, ${t.overdue}` }),
  );
  expect(screen.getByText("Kritik · Elektrik Bakım")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: t.open }));
  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/dogrulama/[id]", params: { id: "w1" } });

  await fireEvent.press(screen.getByRole("button", { name: t.close }));
  expect(screen.queryByRole("button", { name: t.open })).not.toBeOnTheScreen();
});

it("offers verification for a finished repair, and says when the pins cannot be read", async () => {
  const { rerender } = await render(<MapScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "IE-2026-000002: Korkuluk" }));
  expect(screen.getByRole("button", { name: tr.isg.verify.open })).toBeOnTheScreen();

  mockMap.mockReturnValue({ isPending: false, isError: true, refetch: jest.fn() });
  await rerender(<MapScreen />);
  expect(screen.getByText(t.loadError)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: tr.unreachable.retry })).toBeOnTheScreen();
});
