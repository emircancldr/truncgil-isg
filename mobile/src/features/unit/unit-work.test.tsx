import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import WorkScreen from "@/app/(unit)/isler";
import { tr } from "@/messages/tr";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({ router: { navigate: (...a: unknown[]) => mockNavigate(...a) } }));

jest.mock("@/features/auth/auth-provider", () => ({
  useUser: () => ({ id: "m", permissions: ["workorder.assign"] }),
}));

const mockSearch = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  searchWorkOrders: (params: object) => mockSearch(params),
  useListMyTeams: () => ({
    isSuccess: true,
    data: {
      data: [
        {
          unitId: "m1",
          unitName: "Mekanik Bakım",
          members: [{ userId: "u2", fullName: "Tolga Kılıç" }],
        },
      ],
    },
  }),
}));

const t = tr.unit.work;
const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } });

it("shows the unit's work by state, with who holds each job", async () => {
  mockSearch.mockImplementation(async ({ status }: { status: string[] }) => ({
    data: {
      page: 0,
      totalPages: 1,
      totalElements: 1,
      content: [
        status[0] === "OPEN"
          ? {
              id: "w1",
              woNo: "IE-2026-000124",
              title: "Işık perdesi",
              status: "OPEN",
              priority: "P2",
            }
          : {
              id: "w2",
              woNo: "IE-2026-000071",
              title: "Konveyör",
              status: "ASSIGNED",
              assigneeId: "u2",
            },
      ],
    },
  }));
  await render(
    <QueryClientProvider client={client}>
      <WorkScreen />
    </QueryClientProvider>,
  );

  expect(await screen.findByText(`IE-2026-000124 · Yüksek · ${t.unassigned}`)).toBeOnTheScreen();
  expect(mockSearch).toHaveBeenCalledWith(
    expect.objectContaining({ status: ["OPEN"], sort: ["responseDueAt,asc"] }),
  );
  // One unit: no unit switch.
  expect(screen.queryByRole("tab", { name: t.allUnits })).not.toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("tab", { name: t.tabs.assigned }));
  expect(await screen.findByText("IE-2026-000071 · Sorumlu: Tolga Kılıç")).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("button", { name: /^Konveyör,/ }));
  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/gorev/[id]", params: { id: "w2" } });
});
