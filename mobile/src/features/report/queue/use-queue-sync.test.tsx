import { getListMyReportsQueryKey } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { NetworkError } from "@/features/auth/transport";

import { listReports, queueStore } from "./db";
import { discardQueued, queueReport } from "./queue";
import { useQueueSync } from "./use-queue-sync";

jest.mock("expo-sqlite", () => jest.requireActual("@/test/sqlite"));
jest.mock("./files", () => ({ dropFiles: () => undefined }));

let mockNetwork: (state: { isConnected: boolean }) => void;
jest.mock("@react-native-community/netinfo", () => ({
  __esModule: true,
  default: {
    configure: () => undefined,
    addEventListener: (listener: typeof mockNetwork) => {
      mockNetwork = listener;
      return () => undefined;
    },
  },
}));

const mockSubmit = jest.fn();
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  submitReport: (...args: unknown[]) => mockSubmit(...args),
}));

const USER = "user-1";
const report = {
  type: "NEAR_MISS" as const,
  description: "Koli raftan düşüyordu",
  source: "IOS" as const,
  position: { type: "Point" as const, coordinates: [37.3, 37.0] },
};
const queue = (key: string, userId = USER) => queueReport({ key, userId, report, media: [] });
const waiting = async (userId = USER) => (await listReports(userId)).map((r) => r.key);

let toFront: (status: AppStateStatus) => void;
const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
const invalidate = jest.spyOn(client, "invalidateQueries");
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const signIn = (userId: string | undefined) => renderHook(() => useQueueSync(userId), { wrapper });
const online = () => mockSubmit.mockResolvedValue({ data: {} });

beforeEach(() => {
  jest.clearAllMocks();
  mockSubmit.mockReset().mockRejectedValue(new NetworkError());
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
    toFront = listener as typeof toFront;
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
});
afterEach(async () => {
  for (const key of ["k1", "k2"]) {
    await discardQueued(key);
  }
});

it("sends what waited once the connection returns", async () => {
  await queue("k1");
  const { unmount } = await signIn(USER);
  await waitFor(() => expect(mockSubmit).toHaveBeenCalledTimes(1));
  expect(await waiting()).toEqual(["k1"]);

  online();
  await act(async () => mockNetwork({ isConnected: false }));
  await act(async () => mockNetwork({ isConnected: true }));

  await waitFor(async () => expect(await waiting()).toEqual([]));
  expect(mockSubmit).toHaveBeenLastCalledWith(expect.anything(), {
    headers: { "Idempotency-Key": "k1" },
  });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: getListMyReportsQueryKey() });
  await unmount();
});

it("tries again when the app comes to the front", async () => {
  await queue("k1");
  const { unmount } = await signIn(USER);
  await waitFor(() => expect(mockSubmit).toHaveBeenCalledTimes(1));

  online();
  await act(async () => toFront("background"));
  expect(mockSubmit).toHaveBeenCalledTimes(1);
  await act(async () => toFront("active"));

  await waitFor(async () => expect(await waiting()).toEqual([]));
  await unmount();
});

it("sends at start what was cut off while sending, and only the signed-in person's", async () => {
  online();
  await queue("k1");
  await queueStore(USER, discardQueued).update("k1", { state: "sending" });
  await queue("k2", "user-2");

  const nobody = await signIn(undefined);
  expect(mockSubmit).not.toHaveBeenCalled();
  await nobody.unmount();

  const { unmount } = await signIn(USER);
  await waitFor(async () => expect(await waiting()).toEqual([]));

  expect(await waiting("user-2")).toEqual(["k2"]);
  expect(mockSubmit).toHaveBeenCalledTimes(1);
  await unmount();
});
