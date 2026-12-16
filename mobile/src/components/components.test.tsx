import { fireEvent, render, screen } from "@testing-library/react-native";

import { Button } from "./button";
import { ListItem } from "./list-item";
import { TextField } from "./text-field";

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
