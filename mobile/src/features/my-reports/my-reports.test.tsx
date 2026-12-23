import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import MyReportsScreen from "@/app/(employee)/bildirimlerim";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

jest.mock("@/features/report/queue/pending-reports", () => ({ PendingReports: () => null }));

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({ router: { navigate: (...a: unknown[]) => mockNavigate(...a) } }));

const mockList = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  listMyReports: (params: { page: number }) => mockList(params),
}));

const page = (n: number) => ({
  data: {
    page: n,
    totalPages: 2,
    totalElements: 21,
    content: Array.from({ length: n === 0 ? 20 : 1 }, (_, i) => ({
      id: `r${n * 20 + i}`,
      reportNo: `BLD-2026-${String(n * 20 + i).padStart(6, "0")}`,
      excerpt: `Bildirim ${n * 20 + i}`,
      status: "SUBMITTED",
    })),
  },
});

// No cache timers left behind when the test ends.
const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });

it("loads the next page near the end and opens a report", async () => {
  mockList.mockImplementation(async ({ page: n }) => page(n));
  await render(
    <QueryClientProvider client={client}>
      <MyReportsScreen />
    </QueryClientProvider>,
  );
  expect(await screen.findByText("Bildirim 0")).toBeOnTheScreen();
  expect(screen.queryByText("Bildirim 20")).not.toBeOnTheScreen();

  await fireEvent.scroll(screen.getByTestId("screen-scroll"), {
    nativeEvent: {
      layoutMeasurement: { height: 800 },
      contentOffset: { y: 1600 },
      contentSize: { height: 2600 },
    },
  });
  expect(await screen.findByText("Bildirim 20")).toBeOnTheScreen();
  expect(mockList).toHaveBeenLastCalledWith({ page: 1, size: 20 });

  await fireEvent.press(screen.getByRole("button", { name: /^Bildirim 3,/ }));
  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/bildirim/[id]", params: { id: "r3" } });
});
