import { ApiError } from "@isg/api-client";
import { render, screen } from "@testing-library/react-native";

import { queryWrapper } from "@/lib/test-query";
import { tr } from "@/messages/tr";

import { TaskDetail } from "./task-detail";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("react-native-maps", () => {
  const { View } = jest.requireActual("react-native");
  return { __esModule: true, default: View, Marker: View };
});

// The actions have tests of their own.
jest.mock("./task-actions", () => ({ TaskActions: () => null }));

const mockOrder = jest.fn();
const none = { data: { data: { items: [] } }, isPending: false, isError: false };
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  useGetWorkOrder: () => mockOrder(),
  useGetReport: () => ({
    data: {
      data: {
        description: "Panonun kapağı kırılmış, kablolar açıkta.",
        context: { locationName: "Ana Dağıtım Pano Odası" },
        position: { type: "Point", coordinates: [37.31, 37.03] },
        attachments: [{ id: "a1", kind: "PHOTO", url: "https://s/a1" }],
      },
    },
  }),
  useGetWorkOrderTimeline: () => ({
    ...none,
    data: { data: { items: [{ id: 1, eventType: "WORK_ORDER_HOLD", actorName: "Can Usta" }] } },
  }),
  useListWorkOrderComments: () => none,
}));

const t = tr.tasks.task;
const answer = (data: object) => ({ data: { data }, isFetching: false, refetch: jest.fn() });

it("shows the work, the reported place and photos, the open hold and the history", async () => {
  mockOrder.mockReturnValue(
    answer({
      id: "w1",
      woNo: "IE-2026-000031",
      title: "Pano kapağını değiştir",
      description: "Kapak yenisiyle değiştirilecek.",
      status: "ON_HOLD",
      priority: "P1",
      interimMeasure: "Pano önü şeritle kapatıldı.",
      holds: [{ reason: "MATERIAL", note: "Kapak sipariş edildi." }],
      reports: [{ reportId: "r1", linkType: "ORIGIN" }],
    }),
  );
  await render(<TaskDetail id="w1" onBack={jest.fn()} />, { wrapper: queryWrapper() });

  expect(screen.getByText("IE-2026-000031")).toBeOnTheScreen();
  expect(screen.getByText(tr.workOrderStatus.ON_HOLD)).toBeOnTheScreen();
  expect(screen.getByText(`${t.interim}: Pano önü şeritle kapatıldı.`)).toBeOnTheScreen();
  expect(
    screen.getByText("Beklemede: Malzeme bekleniyor · Kapak sipariş edildi."),
  ).toBeOnTheScreen();
  expect(screen.getByText("Panonun kapağı kırılmış, kablolar açıkta.")).toBeOnTheScreen();
  expect(screen.getByText("Ana Dağıtım Pano Odası")).toBeOnTheScreen();
  expect(screen.getByRole("imagebutton", { name: "1. fotoğraf" })).toBeOnTheScreen();
  expect(screen.getByText(tr.activity.events.WORK_ORDER_HOLD)).toBeOnTheScreen();
});

it("says when the task is not the user's or no longer exists", async () => {
  mockOrder.mockReturnValue({
    error: new ApiError(404, { status: 404 }),
    isFetching: false,
    refetch: jest.fn(),
  });
  await render(<TaskDetail id="w9" onBack={jest.fn()} />, { wrapper: queryWrapper() });
  expect(screen.getByText(t.notFound)).toBeOnTheScreen();
});
