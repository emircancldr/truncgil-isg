import { ApiError } from "@isg/api-client";
import { render, screen } from "@testing-library/react-native";

import { queryWrapper } from "@/lib/test-query";
import { tr } from "@/messages/tr";

import { ReportDetail } from "./report-detail";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);
jest.mock("react-native-maps", () => {
  const { View } = jest.requireActual("react-native");
  return { __esModule: true, default: View, Marker: View };
});

const mockReport = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  useGetReport: () => mockReport(),
  useGetReportTimeline: () => ({
    isPending: false,
    isError: false,
    data: {
      data: {
        items: [
          { id: 1, eventType: "REPORT_SUBMIT", actorName: "Ahmet Yılmaz" },
          { id: 2, eventType: "COMMENT", actorName: "Selin Aydın", details: { commentId: "c1" } },
          { id: 3, eventType: "REPORT_REJECT", details: { reason: "Aynı yer zaten bildirildi." } },
        ],
      },
    },
  }),
  useListReportComments: () => ({ data: { data: { items: [{ id: "c1", body: "Hangi kat?" }] } } }),
}));

const t = tr.myReports.detail;
const answer = (data: object) => ({ data: { data }, isFetching: false, refetch: jest.fn() });

it("shows how a closed report was resolved, with its history", async () => {
  mockReport.mockReturnValue(
    answer({
      id: "r1",
      reportNo: "BLD-2026-000151",
      status: "CLOSED",
      type: "FAULT",
      description: "Pompa su kaçırıyor.",
      position: { type: "Point", coordinates: [37.31, 37.03] },
      context: { locationName: "Kazan dairesi" },
      closure: {
        woNo: "IE-2026-000020",
        resolutionNote: "Conta değiştirildi.",
        photos: [{ id: "p1", kind: "PHOTO", url: "https://s/p1", thumbnailUrl: "https://s/t1" }],
      },
    }),
  );
  await render(<ReportDetail id="r1" onBack={jest.fn()} />, { wrapper: queryWrapper() });

  expect(screen.getByText("BLD-2026-000151")).toBeOnTheScreen();
  expect(screen.getByText(tr.reportStatus.CLOSED)).toBeOnTheScreen();
  expect(screen.getByText(t.closure)).toBeOnTheScreen();
  expect(screen.getByText("Conta değiştirildi.")).toBeOnTheScreen();
  expect(screen.getByRole("imagebutton", { name: t.photo(1) })).toBeOnTheScreen();
  expect(screen.getByText("Kazan dairesi")).toBeOnTheScreen();
  expect(screen.getByText(tr.activity.events.REPORT_SUBMIT)).toBeOnTheScreen();
  expect(screen.getByText("Hangi kat?")).toBeOnTheScreen();
  expect(screen.getByText("Aynı yer zaten bildirildi.")).toBeOnTheScreen();
});

it("tells a missing report apart from one that did not load", async () => {
  const refetch = jest.fn();
  mockReport.mockReturnValue({ error: new ApiError(404, {}), isFetching: false, refetch });
  const { rerender } = await render(<ReportDetail id="r1" onBack={jest.fn()} />, {
    wrapper: queryWrapper(),
  });
  expect(screen.getByText(t.notFound)).toBeOnTheScreen();

  mockReport.mockReturnValue({ error: new ApiError(500, {}), isFetching: false, refetch });
  await rerender(<ReportDetail id="r1" onBack={jest.fn()} />);
  expect(screen.getByText(t.loadError)).toBeOnTheScreen();
});
