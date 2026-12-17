import type { ReactElement, ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  type RefreshControlProps,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { spacing } from "@/theme/theme";

import { Backdrop } from "./glass/backdrop";

type Props = {
  children: ReactNode;
  /** Centres short content, for the sign-in screens. */
  centered?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
};

/** A scrolling page: large text sizes and the keyboard must never push content out of reach. */
export function Screen({ children, centered, refreshControl }: Props) {
  // Inside the tabs this includes the bar, which floats over the end of the page.
  const { bottom } = useSafeAreaInsets();
  return (
    <SafeAreaView edges={["top"]} style={styles.fill}>
      <Backdrop />
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: bottom + spacing.xl },
            centered ? styles.centered : null,
          ]}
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
