import { useState, type ReactElement, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { spacing, useColors } from "@/theme/theme";

import { Backdrop } from "./glass/backdrop";

type Props = {
  children: ReactNode;
  /** Centres short content, for the sign-in screens. */
  centered?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Buttons that float over the end of the page; the keyboard covers them, never a field. */
  footer?: ReactNode;
  /** Another value starts the page at its top again, for forms with steps. */
  page?: string;
  /** Called when the end of the page comes near, to load more of a long list. */
  onEndReached?: () => void;
};

/** A scrolling page: large text sizes and the keyboard must never push content out of reach. */
export function Screen({ children, centered, refreshControl, footer, page, onEndReached }: Props) {
  const { background } = useColors();
  const [footerHeight, setFooterHeight] = useState(0);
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
          key={page}
          testID="screen-scroll"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: (footer ? footerHeight : bottom) + spacing.xl },
            centered ? styles.centered : null,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          refreshControl={refreshControl}
          scrollEventThrottle={200}
          onScroll={
            onEndReached
              ? ({ nativeEvent: { layoutMeasurement, contentOffset, contentSize } }) => {
                  if (layoutMeasurement.height + contentOffset.y > contentSize.height - 400) {
                    onEndReached();
                  }
                }
              : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {footer ? (
        <View
          pointerEvents="box-none"
          onLayout={({ nativeEvent }) => setFooterHeight(nativeEvent.layout.height)}
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(bottom, spacing.md),
              // Content fades out behind the buttons instead of showing through them.
              backgroundImage: `linear-gradient(${background}00, ${background}f7 40%)`,
            },
          ]}
        >
          <View style={styles.buttons}>{footer}</View>
        </View>
      ) : null}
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
  footer: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  buttons: {
    flexDirection: "row",
    gap: spacing.md,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  centered: { justifyContent: "center" },
});
