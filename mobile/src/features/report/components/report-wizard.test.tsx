import { ApiError } from "@isg/api-client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Alert, BackHandler } from "react-native";

import { NetworkError } from "@/features/auth/transport";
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

const mockSubmit = jest.fn();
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
  submitReport: (...args: unknown[]) => mockSubmit(...args),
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
  finish: jest.fn(),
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
  mockMedia.finish.mockResolvedValue([PHOTO]);
  mockSubmit.mockReset().mockResolvedValue({ data: { reportNo: "BLD-2026-000042" } });
});

const wizard = (startScanning = false) => (
  <QueryClientProvider client={new QueryClient()}>
    <ReportWizard onClose={onClose} onAnother={onAnother} startScanning={startScanning} />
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

it("sends the report and shows its number", async () => {
  await fillIn();
  await press(t.submit);

  expect(mockSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ type: "FAULT", attachmentIds: [PHOTO] }),
    expect.anything(),
  );
  expect(screen.getByText(/BLD-2026-000042/)).toBeOnTheScreen();
  await press(t.done.another);
  expect(onAnother).toHaveBeenCalled();
});

it("keeps the form after a failure and sends it again under the same key", async () => {
  mockSubmit.mockRejectedValueOnce(new NetworkError());
  await fillIn();
  await press(t.submit);
  expect(screen.getByRole("alert")).toHaveTextContent(new RegExp(tr.errors.network));
  expect(screen.getByLabelText(t.details.description)).toHaveProp("value", "Pompa kaçırıyor");

  await press(t.submit);

  const keys = mockSubmit.mock.calls.map(([, options]) => options.headers["Idempotency-Key"]);
  expect(keys).toEqual([`key-${mockId}`, `key-${mockId}`]);
  expect(screen.getByText(t.done.title)).toBeOnTheScreen();
});

it("drops an old error when the user goes back to fix it", async () => {
  mockSubmit.mockRejectedValueOnce(new ApiError(422, { code: "OUTSIDE_SITE" }));
  await fillIn();
  await press(t.submit);
  expect(screen.getByText(t.errors.OUTSIDE_SITE)).toBeOnTheScreen();

  await press(t.back);
  expect(screen.queryByText(t.errors.OUTSIDE_SITE)).not.toBeOnTheScreen();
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

  expect(mockSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ locationId: LOCATION, equipmentId: EQUIPMENT }),
    expect.anything(),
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
