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
  useUser: () => ({ id: "u1", permissions: ["workorder.work"] }),
}));

const mockSearch = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  searchWorkOrders: (params: object) => mockSearch(params),
}));

const answer = (content: object[]) => ({
  data: { page: 0, totalPages: 1, totalElements: content.length, content },
});

// No cache timers left behind when the test ends.
const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } });

it("lists the person's open tasks by deadline, then what they finished", async () => {
  mockSearch.mockImplementation(async ({ status }: { status: string[] }) =>
    status.includes("CLOSED")
      ? answer([{ id: "w2", woNo: "IE-2026-000002", title: "Lamba değişti", status: "CLOSED" }])
      : answer([
          {
            id: "w1",
            woNo: "IE-2026-000001",
            title: "Pano kapağı kırık",
            status: "IN_PROGRESS",
            priority: "P2",
            overdue: true,
            resolutionDueAt: "2026-12-20T09:00:00Z",
          },
        ]),
  );
  await render(
    <QueryClientProvider client={client}>
      <WorkScreen />
    </QueryClientProvider>,
  );

  expect(await screen.findByText("Pano kapağı kırık")).toBeOnTheScreen();
  expect(screen.getByText("IE-2026-000001 · Yüksek")).toBeOnTheScreen();
  expect(screen.getByText(/^Termin geçti: /)).toBeOnTheScreen();
  expect(mockSearch).toHaveBeenCalledWith(
    expect.objectContaining({
      status: ["ASSIGNED", "IN_PROGRESS", "ON_HOLD"],
      assigneeId: "u1",
      sort: ["resolutionDueAt,asc"],
      page: 0,
    }),
  );

  await fireEvent.press(screen.getByRole("tab", { name: tr.tasks.list.tabs.done }));
  expect(await screen.findByText("Lamba değişti")).toBeOnTheScreen();
  expect(screen.queryByText(/^Termin/)).not.toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("button", { name: /^Lamba değişti,/ }));
  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/gorev/[id]", params: { id: "w2" } });
});
