import { palettes } from "./theme";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe.each(["light", "dark"] as const)("%s palette", (name) => {
  const c = palettes[name];
  it.each([
    ["text", c.text, c.background],
    ["text on card", c.text, c.card],
    ["muted text", c.textMuted, c.background],
    ["muted text on card", c.textMuted, c.card],
    ["text on secondary", c.text, c.secondary],
    ["red text", c.primaryText, c.background],
    ["red text on card", c.primaryText, c.card],
    ["button", c.onPrimary, c.primary],
    ["pressed button", c.onPrimary, c.primaryPressed],
    ["badge", c.onAccent, c.accent],
    ["error", c.danger, c.dangerSurface],
  ])("%s has a contrast of at least 4.5:1", (_label, front, back) => {
    expect(contrast(front, back)).toBeGreaterThanOrEqual(4.5);
  });

  it("outlines text fields with at least 3:1", () => {
    expect(contrast(c.inputBorder, c.card)).toBeGreaterThanOrEqual(3);
  });
});
