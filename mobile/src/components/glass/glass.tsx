import { BlurView } from "expo-blur";
import { GlassView } from "expo-glass-effect";
import { StyleSheet, View, type ViewProps } from "react-native";

import { useColors, useScheme } from "@/theme/theme";

import { useGlassMode } from "./use-glass-mode";

type Props = ViewProps & {
  /** Colours the glass red, for the main action of a screen. */
  primary?: boolean;
  /** Lets the glass swell and shine under the finger; for surfaces that can be pressed. */
  interactive?: boolean;
  /** Draws the plain sheet everywhere. For rows of long lists, where live glass costs too much. */
  still?: boolean;
};

/**
 * The glass surface of the app, the counterpart of the web panel's Liquid Glass kit. Every card,
 * button and field is drawn on it, so the material is chosen in one place (ADR-0003).
 */
export function Glass({
  primary = false,
  interactive = false,
  still = false,
  style,
  ...props
}: Props) {
  const colors = useColors();
  const scheme = useScheme();
  const system = useGlassMode();
  const mode = still && system !== "solid" ? "sheet" : system;

  if (mode === "liquid") {
    // The effect keeps the value of `isInteractive` it was created with, hence the key.
    return (
      <GlassView
        key={String(interactive)}
        {...props}
        isInteractive={interactive}
        colorScheme={scheme}
        tintColor={primary ? colors.primary : undefined}
        style={style}
      />
    );
  }
  const rim = { borderWidth: 1, borderColor: primary ? colors.primary : colors.glassRim };
  if (mode === "blur" && !primary) {
    return (
      <BlurView
        {...props}
        intensity={40}
        tint={scheme}
        style={[styles.clip, { backgroundColor: colors.glass }, rim, style]}
      />
    );
  }
  const fill = primary ? colors.primary : mode === "solid" ? colors.card : colors.glass;
  return <View {...props} style={[{ backgroundColor: fill }, rim, style]} />;
}

const styles = StyleSheet.create({ clip: { overflow: "hidden" } });
