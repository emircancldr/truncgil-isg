import { ApiError } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Alert } from "react-native";

import { NetworkError } from "@/features/auth/transport";
import { tr } from "@/messages/tr";

import { PendingReports } from "./pending-reports";
import { discardQueued, queueReport, sendQueued } from "./queue";

jest.mock("expo-sqlite", () => jest.requireActual("@/test/sqlite"));
jest.mock("./files", () => ({ keptUri: () => "file:///x.jpg", dropFiles: () => undefined }));
jest.mock("@/features/auth/auth-provider", () => ({ useUser: () => ({ id: "user-1" }) }));

const mockSubmit = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  submitReport: (...args: unknown[]) => mockSubmit(...args),
}));

const t = tr.report.queue;
const report = {
  type: "NEAR_MISS" as const,
  description: "Koli raftan düşüyordu",
  source: "IOS" as const,
  position: { type: "Point" as const, coordinates: [37.3, 37.0] },
};
const queue = () => queueReport({ key: "k1", userId: "user-1", report, media: [] });
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PendingReports />
    </QueryClientProvider>,
  );

beforeEach(() => mockSubmit.mockReset().mockResolvedValue({ data: {} }));
afterEach(() => discardQueued("k1"));

it("shows nothing while nothing waits, and a report once it is queued", async () => {
  await show();
  expect(screen.queryByText(t.title)).not.toBeOnTheScreen();

  await act(queue);

  expect(screen.getByText(t.pending)).toBeOnTheScreen();
  expect(screen.getByText(report.description)).toBeOnTheScreen();
  expect(
    screen.getByText(new RegExp(`${tr.report.types.NEAR_MISS.label} · .* · Ek yok`)),
  ).toBeOnTheScreen();
});

it("sends a waiting report on demand and takes it off the list", async () => {
  await queue();
  mockSubmit.mockRejectedValueOnce(new NetworkError());
  await show();

  await press(t.sendNow);
  expect(await screen.findByText(t.unreached)).toBeOnTheScreen();

  await press(t.sendNow);
  expect(screen.queryByText(report.description)).not.toBeOnTheScreen();
});

it("says why the server refused a report", async () => {
  await queue();
  mockSubmit.mockRejectedValue(new ApiError(422, { code: "OUTSIDE_SITE" }));
  await sendQueued("k1", "user-1");
  await show();

  expect(await screen.findByText(t.failed)).toBeOnTheScreen();
  expect(screen.getByText(tr.report.errors.OUTSIDE_SITE)).toBeOnTheScreen();
});

it("asks before deleting a report that was never sent", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation();
  await queue();
  await show();

  await press(t.discard);
  expect(screen.getByText(report.description)).toBeOnTheScreen();
  const [, , buttons] = alert.mock.calls[0];
  await act(async () => buttons?.find((b) => b.style === "destructive")?.onPress?.());

  expect(screen.queryByText(report.description)).not.toBeOnTheScreen();
});
