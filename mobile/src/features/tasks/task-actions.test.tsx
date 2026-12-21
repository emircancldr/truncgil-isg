import { ApiError } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import { tr } from "@/messages/tr";

import type { Task } from "./task-body";
import { TaskActions } from "./task-actions";

let mockPermissions: string[] = [];
jest.mock("@/features/auth/auth-provider", () => ({
  useUser: () => ({ id: "u1", permissions: mockPermissions }),
}));

const mockFinish = jest.fn();
let mockItems: object[] = [];
jest.mock("@/features/report/media/use-media", () => ({
  useMedia: () => ({
    items: mockItems,
    error: null,
    busy: false,
    add: jest.fn(),
    remove: jest.fn(),
    retry: jest.fn(),
    finish: () => mockFinish(),
  }),
}));

const mockStart = jest.fn();
const mockHold = jest.fn();
const mockResolve = jest.fn();
const mockAssign = jest.fn();
const mockReturn = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  assignWorkOrder: (...a: unknown[]) => mockAssign(...a),
  returnWorkOrder: (...a: unknown[]) => mockReturn(...a),
  useListMyTeams: () => ({
    isPending: false,
    isError: false,
    data: {
      data: [
        {
          unitId: "m1",
          members: [
            {
              userId: "u2",
              fullName: "Tolga Kılıç",
              title: "Bakım Teknisyeni",
              activeWorkOrders: 1,
            },
            { userId: "u3", fullName: "Volkan Acar", activeWorkOrders: 0 },
          ],
        },
      ],
    },
  }),
  startWorkOrder: (...a: unknown[]) => mockStart(...a),
  holdWorkOrder: (...a: unknown[]) => mockHold(...a),
  resolveWorkOrder: (...a: unknown[]) => mockResolve(...a),
}));

const t = tr.tasks.actions;
const version = { headers: { "If-Match": '"3"' } };
let client: QueryClient;

beforeEach(() => {
  jest.clearAllMocks();
  mockItems = [];
  mockPermissions = [];
  client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });
});

const show = (task: Partial<Task>) =>
  render(
    <QueryClientProvider client={client}>
      <TaskActions task={{ id: "w1", version: 3, assigneeId: "u1", ...task }} />
    </QueryClientProvider>,
  );

it("starts the person's own task with the version they saw", async () => {
  mockStart.mockResolvedValue({});
  await show({ status: "ASSIGNED" });
  await fireEvent.press(screen.getByRole("button", { name: t.start }));
  expect(mockStart).toHaveBeenCalledWith("w1", version);
});

it("leaves starting someone else's task to them", async () => {
  await show({ status: "ASSIGNED", assigneeId: "u2" });
  expect(screen.getByText(t.notYours)).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: t.start })).not.toBeOnTheScreen();
});

it("asks for a note before holding for another reason", async () => {
  mockHold.mockResolvedValue({});
  await show({ status: "IN_PROGRESS" });
  await fireEvent.press(screen.getByRole("tab", { name: t.tabs.hold }));
  await fireEvent.press(screen.getByRole("radio", { name: tr.tasks.holdReasons.OTHER }));
  await fireEvent.press(screen.getByRole("button", { name: t.hold }));
  expect(screen.getByText(t.holdNoteRequired)).toBeOnTheScreen();
  expect(mockHold).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText(t.holdNote), "Vinç bekleniyor.");
  await fireEvent.press(screen.getByRole("button", { name: t.hold }));
  expect(mockHold).toHaveBeenCalledWith(
    "w1",
    { reason: "OTHER", note: "Vinç bekleniyor." },
    version,
  );
});

it("finishes the work only with a repair photo and a note", async () => {
  mockResolve.mockResolvedValue({});
  await show({ status: "IN_PROGRESS" });
  await fireEvent.press(screen.getByRole("button", { name: t.resolve }));
  expect(screen.getByText(t.photosRequired)).toBeOnTheScreen();
  expect(screen.getByText(t.noteRequired)).toBeOnTheScreen();

  mockItems = [{ localId: "l1", kind: "PHOTO", status: "uploaded", attachmentId: "a1" }];
  mockFinish.mockResolvedValue(["a1"]);
  await fireEvent.changeText(screen.getByLabelText(t.resolveNote), "Kapak değiştirildi.");
  await fireEvent.press(screen.getByRole("button", { name: t.resolve }));
  await waitFor(() =>
    expect(mockResolve).toHaveBeenCalledWith(
      "w1",
      { resolutionNote: "Kapak değiştirildi.", attachmentIds: ["a1"] },
      version,
    ),
  );
});

it("tells the user when someone changed the task first, and reads it again", async () => {
  const reload = jest.spyOn(client, "invalidateQueries");
  mockStart.mockRejectedValue(new ApiError(409, { code: "VERSION_CONFLICT" }));
  await show({ status: "ASSIGNED" });
  await fireEvent.press(screen.getByRole("button", { name: t.start }));
  expect(await screen.findByText(tr.tasks.errors.conflict)).toBeOnTheScreen();
  expect(reload).toHaveBeenCalledWith({ queryKey: ["/api/v1/work-orders/w1"] });
});

it("offers finishing again when held work is resumed", async () => {
  const { rerender } = await show({ status: "IN_PROGRESS" });
  await fireEvent.press(screen.getByRole("tab", { name: t.tabs.hold }));
  const again = (status: Task["status"]) => (
    <QueryClientProvider client={client}>
      <TaskActions task={{ id: "w1", version: 4, assigneeId: "u1", status }} />
    </QueryClientProvider>
  );
  await rerender(again("ON_HOLD"));
  await rerender(again("IN_PROGRESS"));
  expect(screen.getByRole("button", { name: t.resolve })).toBeOnTheScreen();
});

it("lets the unit manager hand out unstarted work, not to its current holder", async () => {
  mockPermissions = ["workorder.assign"];
  mockAssign.mockResolvedValue({});
  await show({ status: "ASSIGNED", assigneeId: "u2", unitId: "m1" });
  expect(screen.queryByText(t.notYours)).not.toBeOnTheScreen();
  expect(screen.getByRole("radio", { name: /^Tolga Kılıç, Şu an bu kişide/ })).toBeDisabled();

  await fireEvent.press(screen.getByRole("radio", { name: "Volkan Acar, Boşta" }));
  await fireEvent.press(screen.getByRole("button", { name: tr.unit.manage.reassign }));
  expect(mockAssign).toHaveBeenCalledWith("w1", { assigneeId: "u3" }, version);
});

it("returns work to OHS only with a reason", async () => {
  mockPermissions = ["workorder.assign"];
  mockReturn.mockResolvedValue({});
  await show({ status: "OPEN", assigneeId: undefined, unitId: "m1" });
  await fireEvent.press(screen.getByRole("tab", { name: tr.unit.manage.return }));
  await fireEvent.press(screen.getByRole("button", { name: tr.unit.return.submit }));
  expect(screen.getByText(tr.unit.return.reasonRequired)).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText(tr.unit.return.reason), "Otomasyonun işi.");
  await fireEvent.press(screen.getByRole("button", { name: tr.unit.return.submit }));
  expect(mockReturn).toHaveBeenCalledWith("w1", { reason: "Otomasyonun işi." }, version);
});
