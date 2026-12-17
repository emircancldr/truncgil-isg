import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Backdrop } from "@/components/glass/backdrop";
import { Glass } from "@/components/glass/glass";
import { useAuth } from "@/features/auth/auth-provider";
import { KVKK_NOTICE } from "@/features/auth/kvkk-notice";
import { useSubmit } from "@/features/auth/use-submit";
import { tr } from "@/messages/tr";
import { radius, spacing } from "@/theme/theme";

/** How close to the end counts as read, in points. */
const END_MARGIN = 24;

export default function KvkkScreen() {
  const { acceptKvkk, signOut } = useAuth();
  const { submit, pending, error } = useSubmit();
  const [readToEnd, setReadToEnd] = useState(false);
  // On a tablet the whole notice may fit, and there is nothing to scroll.
  const sizes = useRef({ view: 0, content: 0 });
  const checkFits = () => {
    const { view, content } = sizes.current;
    if (view > 0 && content > 0 && content <= view + END_MARGIN) {
      setReadToEnd(true);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <Backdrop />
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        scrollEventThrottle={100}
        onLayout={(event) => {
          sizes.current.view = event.nativeEvent.layout.height;
          checkFits();
        }}
        onContentSizeChange={(_width, height) => {
          sizes.current.content = height;
          checkFits();
        }}
        onScroll={({ nativeEvent: { contentOffset, layoutMeasurement, contentSize } }) => {
          if (contentOffset.y + layoutMeasurement.height >= contentSize.height - END_MARGIN) {
            setReadToEnd(true);
          }
        }}
      >
        <AppText variant="title">{KVKK_NOTICE.title}</AppText>
        <AppText color="textMuted">{tr.kvkk.subtitle}</AppText>
        {KVKK_NOTICE.sections.map((section) => (
          <View key={section.heading} style={{ gap: spacing.xs }}>
            <AppText variant="heading">{section.heading}</AppText>
            <AppText>{section.body}</AppText>
          </View>
        ))}
      </ScrollView>
      <Glass style={styles.footer}>
        {readToEnd ? null : (
          <AppText variant="caption" color="textMuted" style={styles.hint}>
            {tr.kvkk.scrollHint}
          </AppText>
        )}
        <FormAlert message={error} />
        <Button
          label={pending ? tr.kvkk.accepting : tr.kvkk.accept}
          disabled={!readToEnd}
          busy={pending}
          onPress={() => void submit(acceptKvkk)}
        />
        <Button
          label={tr.signOut}
          variant="secondary"
          disabled={pending}
          onPress={() => void signOut()}
        />
      </Glass>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: spacing.xl, gap: spacing.lg },
  footer: {
    margin: spacing.md,
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.lg,
  },
  hint: { textAlign: "center" },
});
