import { Text, type TextProps } from "react-native";

import { typography, useColors, type Colors } from "@/theme/theme";

type Props = TextProps & {
  variant?: keyof typeof typography;
  color?: keyof Colors;
};

/** Page titles are large already; at the largest text sizes they would fill the screen. */
const TITLE_MAX_SCALE = 1.6;

/** Text in the app's type scale; titles and headings are announced as headings. */
export function AppText({ variant = "body", color = "text", style, ...props }: Props) {
  const colors = useColors();
  const isHeading = variant === "title" || variant === "heading";
  return (
    <Text
      accessibilityRole={isHeading ? "header" : undefined}
      maxFontSizeMultiplier={variant === "title" ? TITLE_MAX_SCALE : undefined}
      {...props}
      style={[typography[variant], { color: colors[color] }, style]}
    />
  );
}
