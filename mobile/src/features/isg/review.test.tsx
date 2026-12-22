import { ApiError } from "@isg/api-client";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import ReviewScreen from "@/app/(isg)/degerlendirme";
import { queryWrapper } from "@/lib/test-query";
import { tr } from "@/messages/tr";

import { ReportReview } from "./report-review";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({ router: { navigate: (...a: unknown[]) => mockNavigate(...a) } }));
jest.mock("@/features/activity/timeline", () => ({ Timeline: () => null }));
jest.mock("@/components/point-map", () => ({ PointMap: () => null }));

const mockSearch = jest.fn();
const mockGet = jest.fn();
const mockReview = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  searchReports: (params: object) => mockSearch(params),
  reviewReport: (...a: unknown[]) => mockReview(...a),
  useGetReport: (id: string) =>
    jest.requireActual("@tanstack/react-query").useQuery({
      queryKey: jest.requireActual("@isg/api-client").getGetReportQueryKey(id),
      queryFn: () => mockGet(id),
    }),
}));

const t = tr.isg.review;
const report = {
  id: "r1",
  reportNo: "BLD-2026-000007",
  description: "Pano kapağı açık kalmış.",
  type: "UNSAFE_CONDITION",
  source: "IOS",
  status: "SUBMITTED",
  version: 2,
  context: { reporterName: "Ayşe Demir", siteName: "Gebze", locationName: "Pres hattı" },
};

beforeEach(() => jest.clearAllMocks());

it("lists the reports waiting for a decision, the oldest first", async () => {
  mockSearch.mockResolvedValue({
    data: {
      page: 0,
      totalPages: 1,
      totalElements: 1,
      content: [
        {
          id: "r1",
          reportNo: "BLD-2026-000007",
          excerpt: "Pano kapağı açık kalmış.",
          type: "UNSAFE_CONDITION",
          status: "SUBMITTED",
          createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
        },
      ],
    },
  });
  await render(<ReviewScreen />, { wrapper: queryWrapper() });

  await fireEvent.press(await screen.findByRole("button", { name: /^Pano kapağı/ }));

  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/inceleme/[id]", params: { id: "r1" } });
  expect(screen.getByText("Bildirildi: 3 sa önce")).toBeOnTheScreen();
  expect(mockSearch).toHaveBeenCalledWith(
    expect.objectContaining({
      status: ["SUBMITTED", "UNDER_REVIEW"],
      sort: ["createdAt,asc"],
      page: 0,
    }),
  );
});

it("takes a new report under review and shows the new state", async () => {
  mockGet
    .mockResolvedValueOnce({ data: report })
    .mockResolvedValue({ data: { ...report, status: "UNDER_REVIEW", version: 3 } });
  mockReview.mockResolvedValue({});
  await render(<ReportReview id="r1" onBack={jest.fn()} />, { wrapper: queryWrapper() });

  expect(await screen.findByText("Ayşe Demir")).toBeOnTheScreen();
  expect(screen.getByText("Gebze · Pres hattı")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: t.start }));

  expect(mockReview).toHaveBeenCalledWith("r1", { headers: { "If-Match": '"2"' } });
  expect(await screen.findByText(t.reviewTitle)).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: t.start })).not.toBeOnTheScreen();
});

it("reloads a report someone else changed meanwhile and says so", async () => {
  mockGet.mockResolvedValue({ data: report });
  mockReview.mockRejectedValue(new ApiError(409, { code: "VERSION_CONFLICT" }));
  await render(<ReportReview id="r1" onBack={jest.fn()} />, { wrapper: queryWrapper() });

  await fireEvent.press(await screen.findByRole("button", { name: t.start }));

  expect(await screen.findByText(tr.tasks.errors.conflict)).toBeOnTheScreen();
  await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
});
