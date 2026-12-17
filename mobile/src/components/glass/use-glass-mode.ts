import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useSyncExternalStore } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * - `liquid`: Apple's own Liquid Glass (iOS 26 and later).
 * - `blur`: the system blur of older iOS versions.
 * - `sheet`: a translucent sheet with a light rim (Android).
 * - `solid`: no transparency, when the user asked the system for that.
 */
export type GlassMode = "liquid" | "blur" | "sheet" | "solid";

const platformMode: GlassMode =
  Platform.OS !== "ios"
    ? "sheet"
    : isLiquidGlassAvailable() && isGlassEffectAPIAvailable()
      ? "liquid"
      : "blur";

let reduceTransparency = false;

function subscribe(notify: () => void) {
  const set = (value: boolean) => {
    reduceTransparency = value;
    notify();
  };
  const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", set);
  void AccessibilityInfo.isReduceTransparencyEnabled().then(set);
  return () => subscription.remove();
}

export function useGlassMode(): GlassMode {
  const reduced = useSyncExternalStore(subscribe, () => reduceTransparency);
  return reduced ? "solid" : platformMode;
}
