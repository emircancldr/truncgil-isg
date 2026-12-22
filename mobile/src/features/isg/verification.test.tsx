import { ApiError } from "@isg/api-client";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import QueueScreen from "@/app/(isg)/degerlendirme";
import { queryWrapper } from "@/lib/test-query";
import { tr } from "@/messages/tr";

import { Verification } from "./verification";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

const mockNavigate = jest.fn();
jest.mock("expo-router", () => ({ router: { navigate: (...a: unknown[]) => mockNavigate(...a) } }));
jest.mock("@/features/activity/timeline", () => ({ Timeline: () => null }));

const mockSearch = jest.fn();
const mockGet = jest.fn();
const mockVerify = jest.fn();
const mockReopen = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  searchReports: () => Promise.resolve({ data: { content: [], totalElements: 0 } }),
  searchWorkOrders: (params: object) => mockSearch(params),
  verifyWorkOrder: (...a: unknown[]) => mockVerify(...a),
  reopenWorkOrder: (...a: unknown[]) => mockReopen(...a),
  useGetWorkOrder: (id: string) =>
    jest.requireActual("@tanstack/react-query").useQuery({
      queryKey: jest.requireActual("@isg/api-client").getGetWorkOrderQueryKey(id),
      queryFn: () => mockGet(id),
    }),
  useGetReport: () => ({
    isPending: false,
    isError: false,
    data: {
      data: {
        description: "Korkuluk yerinden çıkmış.",
        attachments: [{ id: "a1", kind: "PHOTO", url: "http://x/a1" }],
      },
    },
  }),
  useListCatalogUnits: () => ({ data: { data: [{ id: "u1", name: "Yapı ve Tesis Bakım" }] } }),
}));

const { verify, queue } = tr.isg;
const workOrder = {
  id: "w1",
  woNo: "IE-2026-000009",
  title: "Korkuluk onarımı",
  status: "RESOLVED",
  priority: "P2",
  unitId: "u1",
  version: 4,
  resolutionNote: "Korkuluk kaynakla sabitlendi.",
  evidence: [{ id: "a2", kind: "PHOTO", url: "http://x/a2" }],
  reports: [{ reportId: "r1", linkType: "ORIGIN" }],
};
const version = { headers: { "If-Match": '"4"' } };

const open = () => render(<Verification id="w1" onBack={jest.fn()} />, { wrapper: queryWrapper() });

beforeEach(() => jest.clearAllMocks());

it("lists the finished repairs and opens one", async () => {
  mockSearch.mockResolvedValue({
    data: { page: 0, totalPages: 1, totalElements: 1, content: [workOrder] },
  });
  await render(<QueueScreen />, { wrapper: queryWrapper() });

  await fireEvent.press(screen.getByRole("tab", { name: queue.tabs.verify }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Korkuluk onarımı/ }));

  expect(mockNavigate).toHaveBeenCalledWith({ pathname: "/dogrulama/[id]", params: { id: "w1" } });
  expect(mockSearch).toHaveBeenCalledWith(
    expect.objectContaining({ status: ["RESOLVED"], sort: ["resolutionDueAt,asc"] }),
  );
});

it("shows the state before and after, and closes the work order", async () => {
  mockGet
    .mockResolvedValueOnce({ data: workOrder })
    .mockResolvedValue({ data: { ...workOrder, status: "CLOSED", version: 5 } });
  mockVerify.mockResolvedValue({});
  await open();

  expect(await screen.findByText("Korkuluk yerinden çıkmış.")).toBeOnTheScreen();
  expect(screen.getByText("Korkuluk kaynakla sabitlendi.")).toBeOnTheScreen();
  expect(screen.getAllByRole("imagebutton")).toHaveLength(2);
  await fireEvent.press(screen.getByRole("button", { name: verify.actions.verify }));

  expect(mockVerify).toHaveBeenCalledWith("w1", version);
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: verify.actions.verify })).not.toBeOnTheScreen(),
  );
});

it("sends a repair back only with a reason, and reloads one changed meanwhile", async () => {
  mockGet.mockResolvedValue({ data: workOrder });
  mockReopen.mockRejectedValue(new ApiError(409, { code: "VERSION_CONFLICT" }));
  await open();

  await fireEvent.press(await screen.findByRole("tab", { name: verify.actions.tabs.reopen }));
  await fireEvent.press(screen.getByRole("button", { name: verify.actions.reopen }));
  expect(screen.getByText(verify.actions.reasonRequired)).toBeOnTheScreen();
  expect(mockReopen).not.toHaveBeenCalled();

  await fireEvent.changeText(
    screen.getByLabelText(verify.actions.reopenReason),
    " Bir ayak eksik. ",
  );
  await fireEvent.press(screen.getByRole("button", { name: verify.actions.reopen }));

  expect(mockReopen).toHaveBeenCalledWith("w1", { reason: "Bir ayak eksik." }, version);
  expect(await screen.findByText(tr.tasks.errors.conflict)).toBeOnTheScreen();
  await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
});
