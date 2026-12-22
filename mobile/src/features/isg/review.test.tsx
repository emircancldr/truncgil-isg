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
const mockReject = jest.fn();
const mockLink = jest.fn();
const mockConvert = jest.fn();
const mockOrders = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  searchReports: (params: object) => mockSearch(params),
  reviewReport: (...a: unknown[]) => mockReview(...a),
  rejectReport: (...a: unknown[]) => mockReject(...a),
  linkReport: (...a: unknown[]) => mockLink(...a),
  useSearchWorkOrders: (params: object) => mockOrders(params),
  convertReport: (...a: unknown[]) => mockConvert(...a),
  useListCatalogCategories: () => ({
    data: {
      data: [
        { id: "c1", name: "Elektrik", defaultUnitId: "u1", defaultPriority: "P1" },
        { id: "c2", name: "Diğer" },
      ],
    },
  }),
  useListCatalogUnits: () => ({ data: { data: [{ id: "u1", name: "Elektrik Bakım" }] } }),
  useListSlaPolicies: () => ({
    data: { data: [{ priority: "P1", responseMinutes: 60, resolutionMinutes: 480 }] },
  }),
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

const underReview = { ...report, status: "UNDER_REVIEW", version: 3 };
const version = { headers: { "If-Match": '"3"' } };

beforeEach(() => {
  jest.clearAllMocks();
  mockOrders.mockReturnValue({
    isPending: false,
    isError: false,
    data: {
      data: {
        content: [{ id: "w1", woNo: "IE-2026-000003", title: "Pano kapağı", status: "ASSIGNED" }],
      },
    },
  });
});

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

it("rejects only with a reason", async () => {
  mockGet.mockResolvedValue({ data: underReview });
  mockReject.mockResolvedValue({});
  await render(<ReportReview id="r1" onBack={jest.fn()} />, { wrapper: queryWrapper() });
  const triage = tr.isg.triage;

  await fireEvent.press(await screen.findByRole("tab", { name: triage.tabs.reject }));
  await fireEvent.press(screen.getByRole("button", { name: triage.reject.submit }));
  expect(screen.getByText(triage.reject.required)).toBeOnTheScreen();
  expect(mockReject).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText(triage.reject.reason), " Tesis dışı. ");
  await fireEvent.press(screen.getByRole("button", { name: triage.reject.submit }));
  expect(mockReject).toHaveBeenCalledWith("r1", { reason: "Tesis dışı." }, version);
});

it("links the report to the chosen open work order", async () => {
  mockGet.mockResolvedValue({ data: underReview });
  mockLink.mockRejectedValue(new ApiError(409, { code: "REPORT_ALREADY_LINKED" }));
  await render(<ReportReview id="r1" onBack={jest.fn()} />, { wrapper: queryWrapper() });
  const { link, tabs } = tr.isg.triage;

  await fireEvent.press(await screen.findByRole("tab", { name: tabs.link }));
  await fireEvent.press(await screen.findByRole("button", { name: link.submit }));
  expect(screen.getByText(link.required)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("radio", { name: /^Pano kapağı/ }));
  await fireEvent.press(screen.getByRole("button", { name: link.submit }));

  expect(mockLink).toHaveBeenCalledWith("r1", { workOrderId: "w1" }, version);
  expect(await screen.findByText(tr.tasks.errors.alreadyLinked)).toBeOnTheScreen();
});

it("opens a work order with the unit and priority the category suggests", async () => {
  mockGet.mockResolvedValue({ data: { ...underReview, categoryId: "c1" } });
  mockConvert.mockResolvedValue({});
  await render(<ReportReview id="r1" onBack={jest.fn()} />, { wrapper: queryWrapper() });
  const { convert } = tr.isg.triage;

  expect(
    await screen.findByRole("button", { name: `${convert.unit}: Elektrik Bakım` }),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: convert.submit }));
  expect(screen.getByText(convert.interimRequired)).toBeOnTheScreen();
  expect(mockConvert).not.toHaveBeenCalled();

  await fireEvent.changeText(
    screen.getByLabelText(convert.interimRequiredLabel),
    " Enerji kesildi. ",
  );
  await fireEvent.press(screen.getByRole("button", { name: convert.submit }));
  expect(mockConvert).toHaveBeenCalledWith(
    "r1",
    {
      title: "Pano kapağı açık kalmış",
      unitId: "u1",
      priority: "P1",
      categoryId: "c1",
      interimMeasure: "Enerji kesildi.",
    },
    version,
  );
});
