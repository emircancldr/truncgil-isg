import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { tr } from "@/messages/tr";

import { QrScanner } from "./qr-scanner";

jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

let mockScan: (result: { data: string }) => void;
const mockPermission = { granted: true, canAskAgain: true };
const mockRequest = jest.fn();
jest.mock("expo-camera", () => ({
  CameraView: ({ onBarcodeScanned }: { onBarcodeScanned: typeof mockScan }) => {
    mockScan = onBarcodeScanned;
    return null;
  },
  useCameraPermissions: () => [mockPermission, mockRequest],
}));

const t = tr.report.qr;

beforeEach(() => {
  mockPermission.granted = true;
  mockPermission.canAskAgain = true;
});

it("hands over the first label of this system once, whatever comes after", async () => {
  const onCode = jest.fn();
  await render(<QrScanner visible onCode={onCode} onClose={jest.fn()} />);

  await act(async () => mockScan({ data: "https://example.com/menu" }));
  expect(screen.getByText(t.unknown)).toBeOnTheScreen();

  await act(async () => {
    mockScan({ data: "https://isg.example.com/r/e-7kq2mzp9hx" });
    mockScan({ data: "https://isg.example.com/r/e-7kq2mzp9hx" });
  });
  expect(onCode).toHaveBeenCalledTimes(1);
  expect(onCode).toHaveBeenCalledWith("E-7KQ2MZP9HX");
});

it("asks for the camera, and points to the settings once it was refused", async () => {
  mockPermission.granted = false;
  const { rerender } = await render(<QrScanner visible onCode={jest.fn()} onClose={jest.fn()} />);
  await fireEvent.press(screen.getByRole("button", { name: t.allow }));
  expect(mockRequest).toHaveBeenCalled();

  mockPermission.canAskAgain = false;
  await rerender(<QrScanner visible onCode={jest.fn()} onClose={jest.fn()} />);
  expect(screen.getByText(t.denied)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: tr.report.media.openSettings })).toBeOnTheScreen();
});
