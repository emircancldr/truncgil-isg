import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import { timeAgo } from "@/lib/format";
import { tr } from "@/messages/tr";

import { NotificationCenter } from "./notification-center";
import { notificationTarget } from "./target";
import { badgeText } from "./use-unread";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const mockList = jest.fn();
const mockReadOne = jest.fn();
const mockReadAll = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  listNotifications: (params: object) => mockList(params),
  markNotificationRead: (id: string) => mockReadOne(id),
  markAllNotificationsRead: () => mockReadAll(),
}));
jest.mock("./use-unread", () => ({
  ...jest.requireActual("./use-unread"),
  useUnreadCount: () => 1,
}));

const t = tr.notifications;
const MINUTE = 60_000;
const ago = (minutes: number) => new Date(Date.now() - minutes * MINUTE).toISOString();

beforeEach(() => {
  jest.clearAllMocks();
  mockList.mockResolvedValue({
    data: {
      items: [
        {
          id: "n1",
          type: "REPORT_CLOSED",
          reportId: "r1",
          title: "Bildiriminiz giderildi",
          body: "BLD-2026-000101",
          createdAt: ago(5),
        },
        {
          id: "n2",
          type: "WORK_ORDER_ASSIGNED",
          workOrderId: "w1",
          title: "Size iş atandı",
          readAt: ago(1),
        },
      ],
    },
  });
  mockReadOne.mockResolvedValue({});
  mockReadAll.mockResolvedValue({});
});

const client = new QueryClient({
  defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
});

async function setup() {
  const onOpen = jest.fn();
  await render(
    <QueryClientProvider client={client}>
      <NotificationCenter onOpen={onOpen} area="employee" />
    </QueryClientProvider>,
  );
  return onOpen;
}

it("marks an unread notification read and opens its report", async () => {
  const onOpen = await setup();
  const row = await screen.findByRole("button", {
    name: `Bildiriminiz giderildi, BLD-2026-000101, 5 dk önce, ${t.unread}`,
  });

  await fireEvent.press(row);

  expect(onOpen).toHaveBeenCalledWith({ kind: "report", id: "r1" });
  await waitFor(() => expect(mockReadOne).toHaveBeenCalledWith("n1"));
});

it("lists only unread ones on request and marks all read", async () => {
  await setup();
  await fireEvent.press(await screen.findByRole("tab", { name: t.tabs.unread }));
  await waitFor(() =>
    expect(mockList).toHaveBeenLastCalledWith(expect.objectContaining({ unread: true })),
  );

  await fireEvent.press(screen.getByRole("button", { name: t.readAll }));
  await waitFor(() => expect(mockReadAll).toHaveBeenCalled());
});

it("opens the screen of the user's area", () => {
  const report = { kind: "report", id: "r1" };
  const work = { type: "SLA_THRESHOLD", reportId: "r1", workOrderId: "w1" } as const;
  const rejected = { type: "REPORT_REJECTED", reportId: "r1" } as const;
  expect(notificationTarget(rejected, "employee")).toEqual(report);
  expect(notificationTarget({ type: "COMMENT_ADDED", reportId: "r1" }, "unit")).toEqual(report);
  expect(notificationTarget({ type: "REPORT_SUBMITTED", reportId: "r1" }, "isg")).toEqual({
    kind: "review",
    id: "r1",
  });
  expect(notificationTarget(work, "unit")).toEqual({ kind: "task", id: "w1" });
  expect(notificationTarget(work, "isg")).toEqual({ kind: "verify", id: "w1" });
  expect(notificationTarget(rejected, "isg")).toEqual(report);
  expect(notificationTarget(work, "employee")).toBeNull();
});

it("writes the badge and the age of a notification", () => {
  expect([0, 7, 120].map(badgeText)).toEqual([undefined, "7", "99+"]);
  const now = Date.now();
  expect(timeAgo(new Date(now - 20_000).toISOString(), now)).toBe(t.ago.now);
  expect(timeAgo(new Date(now - 3 * 60 * MINUTE).toISOString(), now)).toBe("3 sa önce");
  expect(timeAgo(new Date(now - 2 * 24 * 60 * MINUTE).toISOString(), now)).toBe("2 gün önce");
});
