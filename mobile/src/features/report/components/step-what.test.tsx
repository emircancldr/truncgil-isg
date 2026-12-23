import { fireEvent, render, screen } from "@testing-library/react-native";

import { tr } from "@/messages/tr";

import type { MediaItem, useMedia } from "../media/use-media";
import { StepWhat } from "./step-what";

const t = tr.report;
const item = (patch: Partial<MediaItem>): MediaItem => ({
  localId: "m1",
  kind: "PHOTO",
  mimeType: "image/jpeg",
  uri: "file:///1.jpg",
  status: "uploaded",
  progress: 1,
  ...patch,
});
const media = (patch: Partial<ReturnType<typeof useMedia>> = {}) => ({
  items: [],
  error: null,
  busy: false,
  add: jest.fn(),
  remove: jest.fn(),
  retry: jest.fn(),
  finish: jest.fn(),
  ...patch,
});

it("offers the four types and tells when a photo is required", async () => {
  const onType = jest.fn();
  await render(<StepWhat type="FAULT" onType={onType} media={media()} />);

  expect(screen.getAllByRole("radio")).toHaveLength(4);
  expect(screen.getByRole("radio", { name: t.types.FAULT.label })).toBeChecked();
  expect(screen.getByText(t.media.required)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole("radio", { name: t.types.NEAR_MISS.label }));
  expect(onType).toHaveBeenCalledWith("NEAR_MISS");
});

it("names each file with its state and lets it be retried or removed", async () => {
  const value = media({
    error: "UPLOAD",
    items: [item({}), item({ localId: "m2", status: "failed" })],
  });
  await render(<StepWhat type="FAULT" onType={jest.fn()} media={value} />);

  expect(screen.getByLabelText("1. fotoğraf, Yüklendi")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "2. fotoğraf, Tekrar dene" }));
  expect(value.retry).toHaveBeenCalledWith("m2");
  await fireEvent.press(screen.getByRole("button", { name: "1. fotoğraf: kaldır" }));
  expect(value.remove).toHaveBeenCalledWith("m1");
  expect(screen.getByRole("alert")).toHaveTextContent(new RegExp(tr.report.media.uploadLater));
});

it("offers the settings when the camera is not allowed", async () => {
  await render(<StepWhat onType={jest.fn()} media={media({ error: "CAMERA_DENIED" })} />);

  expect(screen.getByRole("button", { name: t.media.openSettings })).toBeOnTheScreen();
});
