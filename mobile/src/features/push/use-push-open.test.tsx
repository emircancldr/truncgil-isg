import { getGetUnreadNotificationCountQueryKey } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";

import type { Area } from "@/features/auth/stage";

import { usePushOpen } from "./use-push-open";

let mockResponse: unknown = null;
let mockArrive: () => void;
const mockClear = jest.fn();
jest.mock("expo-notifications", () => ({
  DEFAULT_ACTION_IDENTIFIER: "tap",
  setNotificationHandler: () => undefined,
  useLastNotificationResponse: () => mockResponse,
  clearLastNotificationResponse: () => mockClear(),
  addNotificationReceivedListener: (listener: () => void) => {
    mockArrive = listener;
    return { remove: () => undefined };
  },
}));

const mockMarkRead = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  markNotificationRead: (...args: unknown[]) => mockMarkRead(...args),
}));

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({
  router: { navigate: (...args: unknown[]) => mockNavigate(...args) },
}));

const tapped = (data: Record<string, string>, actionIdentifier = "tap") => ({
  actionIdentifier,
  notification: { request: { content: { data } } },
});
const assigned = tapped({ notificationType: "WORK_ORDER_ASSIGNED", workOrderId: "w1" });

const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
const invalidate = jest.spyOn(client, "invalidateQueries");
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const open = (area: Area | null) =>
  renderHook(({ area }: { area: Area | null }) => usePushOpen(area), {
    wrapper,
    initialProps: { area },
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockResponse = null;
  mockMarkRead.mockResolvedValue({});
});

it("opens the task of a tapped assignment", async () => {
  mockResponse = assigned;
  await open("unit");

  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/gorev/[id]", params: { id: "w1" } });
  expect(mockClear).toHaveBeenCalledTimes(1);
});

it("opens a new report on the review screen for the OHS specialist", async () => {
  mockResponse = tapped({ notificationType: "REPORT_SUBMITTED", reportId: "r1" });
  await open("isg");

  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/inceleme/[id]", params: { id: "r1" } });
});

it("marks the tapped notification read", async () => {
  mockResponse = tapped({
    notificationId: "n1",
    notificationType: "REPORT_CLOSED",
    reportId: "r1",
  });
  await open("employee");

  expect(mockMarkRead).toHaveBeenCalledWith("n1");
});

it("waits for sign-in before opening", async () => {
  mockResponse = assigned;
  const { rerender } = await open(null);
  expect(mockNavigate).not.toHaveBeenCalled();

  await rerender({ area: "unit" });
  expect(mockNavigate).toHaveBeenCalledTimes(1);
});

it("stays where it is for another action or an unknown message", async () => {
  mockResponse = tapped({ notificationType: "WORK_ORDER_ASSIGNED", workOrderId: "w1" }, "dismiss");
  await open("unit");
  mockResponse = tapped({});
  await open("unit");

  expect(mockNavigate).not.toHaveBeenCalled();
});

it("refreshes the notification center when a push arrives", async () => {
  await open("unit");
  await act(async () => mockArrive());

  expect(invalidate).toHaveBeenCalledWith({
    queryKey: getGetUnreadNotificationCountQueryKey(),
  });
});
