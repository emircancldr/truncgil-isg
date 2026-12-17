import { StyleSheet, View } from "react-native";

import { useColors } from "@/theme/theme";

/**
 * The brand colours behind the glass, as on the web panel: without something to bend, glass looks
 * like a plain grey sheet. They stand still here; phones in the field should save their battery.
 */
export function Backdrop() {
  const colors = useColors();
  const blob = (color: string) => `radial-gradient(closest-side, ${color}, ${color.slice(0, 7)}00)`;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.clip, { backgroundColor: colors.background }]}
    >
      <View style={[styles.blob, styles.top, { backgroundImage: blob(colors.blobRed) }]} />
      <View style={[styles.blob, styles.middle, { backgroundImage: blob(colors.blobOrange) }]} />
      <View style={[styles.blob, styles.bottom, { backgroundImage: blob(colors.blobGlow) }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  blob: { position: "absolute", width: "130%", aspectRatio: 1 },
  top: { top: "-22%", left: "-55%" },
  middle: { top: "24%", right: "-70%" },
  bottom: { bottom: "-22%", left: "-40%" },
});
