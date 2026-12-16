import type { ReactElement, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type RefreshControlProps,
} from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { spacing, useColors } from "@/theme/theme";

type Props = {
  children: ReactNode;
  /** Centres short content, for the sign-in screens. */
  centered?: boolean;
  edges?: Edge[];
  refreshControl?: ReactElement<RefreshControlProps>;
};

/** A scrolling page: large text sizes and the keyboard must never push content out of reach. */
export function Screen({ children, centered, edges = ["top"], refreshControl }: Props) {
  const colors = useColors();
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.content, centered ? styles.centered : null]}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    padding: spacing.xl,
    gap: spacing.xl,
  },
  centered: { justifyContent: "center" },
});
