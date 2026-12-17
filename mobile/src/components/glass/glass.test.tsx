import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

import { Glass } from "./glass";

jest.mock("expo-glass-effect", () => ({
  GlassView: jest.requireActual("react-native").View,
  isLiquidGlassAvailable: () => true,
  isGlassEffectAPIAvailable: () => true,
}));

const glass = (props = {}) => (
  <Glass testID="glass" {...props}>
    <Text>İçerik</Text>
  </Glass>
);

describe("Glass", () => {
  it("uses the system's Liquid Glass and colours the main action", async () => {
    await render(glass({ primary: true, interactive: true }));
    expect(screen.getByTestId("glass").props).toMatchObject({
      tintColor: "#d41b21",
      isInteractive: true,
    });
  });

  it("draws a plain sheet for the rows of a list", async () => {
    await render(glass({ still: true }));
    expect(screen.getByTestId("glass").props.isInteractive).toBeUndefined();
    expect(screen.getByTestId("glass")).toHaveStyle({ backgroundColor: "#ffffffc2" });
  });

  it("turns solid when the user asks the system for less transparency", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceTransparencyEnabled").mockResolvedValue(true);
    await render(glass());
    await act(async () => undefined);

    expect(screen.getByTestId("glass")).toHaveStyle({ backgroundColor: "#ffffff" });
    expect(screen.getByText("İçerik")).toBeOnTheScreen();
  });
});
