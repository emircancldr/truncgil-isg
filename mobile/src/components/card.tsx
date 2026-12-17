import { StyleSheet, type ViewProps } from "react-native";

import { radius, spacing } from "@/theme/theme";

import { Glass } from "./glass/glass";

export function Card({ style, ...props }: ViewProps) {
  return <Glass {...props} style={[styles.card, style]} />;
}

const styles = StyleSheet.create({
  card: { padding: spacing.lg, gap: spacing.md, borderRadius: radius.lg },
});
