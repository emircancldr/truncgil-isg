import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { Dimensions } from "react-native";

import NotFoundScreen from "../app/+not-found";

import { Button } from "./button";
import { ListItem } from "./list-item";
import { Segmented } from "./segmented";
import { TextField } from "./text-field";

jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));
jest.mock(
  "react-native-safe-area-context",
  () => jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

describe("Button", () => {
  it("ignores presses while busy", async () => {
    const onPress = jest.fn();
    await render(<Button label="Giriş yap" onPress={onPress} busy />);
    const button = screen.getByRole("button", { name: "Giriş yap", busy: true, disabled: true });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("calls back on a press", async () => {
    const onPress = jest.fn();
    await render(<Button label="Giriş yap" onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Giriş yap" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("ListItem", () => {
  it("is read as one row and is a button only when it opens something", async () => {
    const row = { title: "Pano kapağı açık", subtitle: "IE-2026-000012", badge: "Atandı" };
    const { rerender } = await render(<ListItem {...row} />);
    expect(screen.getByLabelText("Pano kapağı açık, IE-2026-000012, Atandı")).toBeOnTheScreen();
    expect(screen.queryByRole("button")).toBeNull();

    await rerender(<ListItem {...row} onPress={jest.fn()} />);
    expect(screen.getByRole("button")).toBeOnTheScreen();
  });
});

describe("TextField", () => {
  it("hides a password until the user reveals it", async () => {
    await render(<TextField label="Şifre" password />);
    expect(screen.getByLabelText("Şifre").props.secureTextEntry).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Şifreyi göster" }));
    expect(screen.getByLabelText("Şifre").props.secureTextEntry).toBe(false);
    expect(screen.getByRole("button", { name: "Şifreyi gizle" })).toBeOnTheScreen();
  });
});

describe("Segmented", () => {
  const tabs = (
    <Segmented
      label="Görev durumu"
      value="active"
      onChange={jest.fn()}
      options={[
        { value: "active", label: "Aktif" },
        { value: "done", label: "Tamamlanan" },
      ]}
    />
  );
  const window = Dimensions.get("window");
  afterEach(() => Dimensions.set({ window }));

  it("shares the width between two tabs", async () => {
    Dimensions.set({ window: { ...window, fontScale: 1 } });
    await render(tabs);
    expect(screen.getByRole("tab", { name: "Aktif" })).toHaveStyle({ flex: 1, minHeight: 48 });
  });

  it("lets the tabs keep their width when the text is large", async () => {
    Dimensions.set({ window: { ...window, fontScale: 2 } });
    await render(tabs);
    expect(screen.getByRole("tab", { name: "Aktif" })).not.toHaveStyle({ flex: 1 });
  });
});

describe("NotFoundScreen", () => {
  it("offers the way back to the home screen", async () => {
    await render(<NotFoundScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Ana sayfaya dön" }));
    expect(router.replace).toHaveBeenCalledWith("/");
  });
});
