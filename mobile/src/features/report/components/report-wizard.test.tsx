import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Alert, BackHandler } from "react-native";

import { tr } from "@/messages/tr";

import type { MediaItem } from "../media/use-media";
import type { Place } from "../place/use-place";
import { ReportWizard } from "./report-wizard";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

let mockId = 0;
jest.mock("expo-crypto", () => ({ randomUUID: () => `key-${++mockId}` }));

const mockQueue = jest.fn();
const mockSend = jest.fn();
const mockDiscard = jest.fn();
jest.mock("../queue/queue", () => ({
  queueReport: (...args: unknown[]) => mockQueue(...args),
  sendQueued: (...args: unknown[]) => mockSend(...args),
  discardQueued: (...args: unknown[]) => mockDiscard(...args),
}));
jest.mock("@/features/auth/auth-provider", () => ({ useUser: () => ({ id: "user-1" }) }));

const mockResolve = jest.fn();
let mockScan: (result: { data: string }) => void;
jest.mock("expo-camera", () => ({
  CameraView: ({ onBarcodeScanned }: { onBarcodeScanned: typeof mockScan }) => {
    mockScan = onBarcodeScanned;
    return null;
  },
  useCameraPermissions: () => [{ granted: true }, jest.fn()],
}));
jest.mock("@isg/api-client", () => ({
  ...jest.requireActual("@isg/api-client"),
  resolveQrCode: () => mockResolve(),
  useListCatalogSites: () => ({ data: { data: [] }, error: null }),
  useListCatalogAreas: () => ({ data: { data: [] } }),
  useListCatalogCategories: () => ({ data: { data: [] } }),
  useSearchCatalogEquipment: () => ({}),
}));
jest.mock("./location-map", () => ({ LocationMap: () => null }));

const mockMedia = {
  items: [] as Partial<MediaItem>[],
  error: null,
  busy: false,
};
jest.mock("../media/use-media", () => ({ useMedia: () => mockMedia }));

const mockPlace: Partial<Place> = {
  pin: [37.3165, 37.0365],
  locating: false,
  start: jest.fn(),
  pinAt: jest.fn(),
};
jest.mock("../place/use-place", () => ({ usePlace: () => mockPlace }));

const t = tr.report;
const PHOTO = "0b6f3c1e-0000-4000-8000-00000000000a";
const photo: Partial<MediaItem> = {
  localId: "m1",
  kind: "PHOTO",
  uri: "file:///1.jpg",
  status: "uploaded",
  attachmentId: PHOTO,
};
const onClose = jest.fn();
const onAnother = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  mockMedia.items = [photo];
  mockMedia.busy = false;
  mockQueue.mockResolvedValue(undefined);
  mockSend.mockReset().mockResolvedValue({
    status: "sent",
    report: { reportNo: "BLD-2026-000042" },
  });
});

const wizard = (startScanning = false, labelCode?: string) => (
  <QueryClientProvider client={new QueryClient()}>
    <ReportWizard
      onClose={onClose}
      onAnother={onAnother}
      startScanning={startScanning}
      labelCode={labelCode}
    />
  </QueryClientProvider>
);
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));

async function fillIn() {
  await render(wizard());
  await fireEvent.press(screen.getByRole("radio", { name: t.types.FAULT.label }));
  await press(t.next);
  await press(t.next);
  await fireEvent.changeText(screen.getByLabelText(t.details.description), "Pompa kaçırıyor");
}

it("asks for a type and its photo before going on", async () => {
  mockMedia.items = [];
  await render(wizard());
  expect(screen.getByRole("button", { name: t.next })).toBeDisabled();

  await fireEvent.press(screen.getByRole("radio", { name: t.types.FAULT.label }));
  expect(screen.getByRole("button", { name: t.next })).toBeDisabled();

  await fireEvent.press(screen.getByRole("radio", { name: t.types.NEAR_MISS.label }));
  await press(t.next);
  expect(screen.getByLabelText(`${t.step(2, 3)}, ${t.steps.where}`)).toBeOnTheScreen();
});

it("queues the report, sends it and shows its number", async () => {
  await fillIn();
  await press(t.submit);

  const key = `key-${mockId}`;
  expect(mockQueue).toHaveBeenCalledWith(
    expect.objectContaining({
      key,
      userId: "user-1",
      report: expect.objectContaining({ type: "FAULT", description: "Pompa kaçırıyor" }),
      media: [photo],
    }),
  );
  expect(mockSend).toHaveBeenCalledWith(key, "user-1");
  expect(screen.getByText(/BLD-2026-000042/)).toBeOnTheScreen();
  await press(t.done.another);
  expect(onAnother).toHaveBeenCalled();
});

it("says the report is kept on the phone when the API cannot be reached", async () => {
  mockSend.mockResolvedValue({ status: "waiting" });
  await fillIn();
  await press(t.submit);

  expect(screen.getByText(t.done.queuedTitle)).toBeOnTheScreen();
  expect(screen.getByText(t.done.queuedBody)).toBeOnTheScreen();
  expect(mockDiscard).not.toHaveBeenCalled();
});

it("stays on a refused form, unqueues it and sends again under the same key", async () => {
  mockSend.mockResolvedValueOnce({ status: "failed", code: "OUTSIDE_SITE" });
  await fillIn();
  await press(t.submit);
  expect(screen.getByRole("alert")).toHaveTextContent(new RegExp(t.errors.OUTSIDE_SITE));
  expect(screen.getByLabelText(t.details.description)).toHaveProp("value", "Pompa kaçırıyor");
  expect(mockDiscard).toHaveBeenCalledWith(`key-${mockId}`);

  await press(t.submit);

  expect(mockSend.mock.calls.map(([key]) => key)).toEqual([`key-${mockId}`, `key-${mockId}`]);
  expect(screen.getByText(t.done.title)).toBeOnTheScreen();
});

it("drops an old error when the user goes back to fix it", async () => {
  mockSend.mockResolvedValueOnce({ status: "failed", code: "OUTSIDE_SITE" });
  await fillIn();
  await press(t.submit);
  expect(screen.getByText(t.errors.OUTSIDE_SITE)).toBeOnTheScreen();

  await press(t.back);
  expect(screen.queryByText(t.errors.OUTSIDE_SITE)).not.toBeOnTheScreen();
});

it("fills the place from a label code that came with the link", async () => {
  mockResolve.mockResolvedValue({
    data: {
      location: { id: "l1", name: "Kazan dairesi" },
      center: { coordinates: [37.31, 37.03] },
    },
  });
  await render(wizard(false, "E-7KQ2MZP9HX"));

  await waitFor(() => expect(mockResolve).toHaveBeenCalledTimes(1));
  expect(mockPlace.pinAt).toHaveBeenCalledWith([37.31, 37.03]);
});

it("ignores a link code that is not a label", async () => {
  await render(wizard(false, "merhaba"));

  expect(mockResolve).not.toHaveBeenCalled();
});

it("sends the place and equipment of a scanned label", async () => {
  const EQUIPMENT = "0b6f3c1e-0000-4000-8000-0000000000e1";
  const LOCATION = "0b6f3c1e-0000-4000-8000-0000000000c1";
  mockResolve.mockResolvedValue({
    data: {
      location: { id: LOCATION, name: "Kazan dairesi" },
      equipment: { id: EQUIPMENT, name: "Buhar kazanı", code: "KZN-1" },
      center: { type: "Point", coordinates: [37.31, 37.03] },
    },
  });
  await render(wizard(true));
  await act(async () => mockScan({ data: "E-7KQ2MZP9HX" }));
  expect(mockPlace.pinAt).toHaveBeenCalledWith([37.31, 37.03]);

  await fireEvent.press(screen.getByRole("radio", { name: t.types.FAULT.label }));
  await press(t.next);
  expect(screen.getByText("Kazan dairesi · Buhar kazanı")).toBeOnTheScreen();
  await press(t.next);
  expect(
    screen.getByRole("button", { name: `${t.details.equipment}: Buhar kazanı` }),
  ).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText(t.details.description), "Basınç yüksek");
  await press(t.submit);

  expect(mockQueue).toHaveBeenCalledWith(
    expect.objectContaining({
      report: expect.objectContaining({ locationId: LOCATION, equipmentId: EQUIPMENT }),
    }),
  );
});

it("waits for the files that are still uploading", async () => {
  mockMedia.busy = true;
  await fillIn();

  expect(screen.getByRole("button", { name: t.uploading })).toBeDisabled();
});

it("asks before a filled form is thrown away", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation();
  await fillIn();
  await press(t.close);

  expect(onClose).not.toHaveBeenCalled();
  const [, , buttons] = alert.mock.calls[0];
  await act(async () => buttons?.find((b) => b.style === "destructive")?.onPress?.());
  expect(onClose).toHaveBeenCalled();
});

it("goes one step back with Android's back button and closes an empty form", async () => {
  const listen = jest.spyOn(BackHandler, "addEventListener");
  const goBack = () =>
    act(async () => void (listen.mock.lastCall?.[1] as (() => boolean) | undefined)?.());
  mockMedia.items = [];
  await render(wizard());
  await goBack();
  expect(onClose).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByRole("radio", { name: t.types.NEAR_MISS.label }));
  await press(t.next);
  await goBack();
  expect(screen.getByLabelText(`${t.step(1, 3)}, ${t.steps.what}`)).toBeOnTheScreen();
  expect(onClose).toHaveBeenCalledTimes(1);
});
