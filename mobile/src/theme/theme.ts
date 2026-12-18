import { createContext, use } from "react";
import { useColorScheme, type TextStyle } from "react-native";

/**
 * The brand colours of the web panel (web/src/app/globals.css). Text pairs meet WCAG AA (4.5:1);
 * theme.test.ts checks them.
 */
const light = {
  background: "#faf7f5",
  card: "#ffffff",
  text: "#2b2a29",
  /** Darker than on the web: here it also stands directly on the coloured backdrop. */
  textMuted: "#55514f",
  primary: "#d41b21",
  onPrimary: "#ffffff",
  /** Red for text and icons on the background or a card. */
  primaryText: "#d41b21",
  secondary: "#f3eeeb",
  accent: "#fdebe5",
  onAccent: "#b3321a",
  danger: "#c81e1e",
  dangerSurface: "#fdecec",
  border: "#e8e1dc",
  /** Outline of a text field: 3:1 against the card, unlike the softer border. */
  inputBorder: "#8f8985",
  /** Glass where the system draws none: a translucent sheet with a light rim. */
  glass: "#ffffffc2",
  glassRim: "#ffffffe6",
  /** The brand colours behind the glass, at the centre of each blob. */
  blobRed: "#e31e2438",
  blobOrange: "#e84f2833",
  blobGlow: "#ff8a5c33",
};

export type Colors = typeof light;

const dark: Colors = {
  background: "#141312",
  card: "#1e1d1c",
  text: "#f4f1ee",
  textMuted: "#aaa5a1",
  primary: "#d92328",
  onPrimary: "#ffffff",
  primaryText: "#ff5a5f",
  secondary: "#2a2827",
  accent: "#3a231e",
  onAccent: "#ffb39e",
  danger: "#ff7a73",
  dangerSurface: "#351c1b",
  border: "#33302f",
  inputBorder: "#7d7774",
  glass: "#282828b8",
  glassRim: "#ffffff2e",
  blobRed: "#e31e2459",
  blobOrange: "#e84f2847",
  blobGlow: "#ff6a3d33",
};

export const palettes = { light, dark };

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { md: 12, lg: 18, pill: 999 } as const;
/** Smallest touch target: 48 dp on Android, 44 pt on iOS. */
export const TOUCH_TARGET = 48;

/** Sizes at the default system setting; React Native scales them with the user's text size. */
export const typography = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: "600" },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  label: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
} as const satisfies Record<string, TextStyle>;

export type Scheme = "light" | "dark";

/** Draws its children in one scheme whatever the system's, such as over the camera image. */
export const SchemeProvider = createContext<Scheme | null>(null);

export function useScheme(): Scheme {
  const forced = use(SchemeProvider);
  const system = useColorScheme();
  return forced ?? (system === "dark" ? "dark" : "light");
}

export function useColors(): Colors {
  return useScheme() === "dark" ? dark : light;
}
