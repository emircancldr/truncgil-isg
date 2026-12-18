import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Glass } from "@/components/glass/glass";
import { IconButton } from "@/components/icon-button";
import { tr } from "@/messages/tr";
import { radius, spacing, useColors } from "@/theme/theme";

import type { LabelState } from "./use-label";

/** The label scanned for this report, or a button to scan one. */
export function LabelField({ state }: { state: LabelState }) {
  const colors = useColors();
  const t = tr.report.qr;
  return (
    <View style={styles.field}>
      {state.label ? (
        <Glass style={styles.card}>
          <Ionicons name="qr-code" size={22} color={colors.primaryText} />
          <View accessible style={styles.texts}>
            <AppText variant="caption" color="textMuted">
              {t.found}
            </AppText>
            <AppText variant="label">{state.label.text}</AppText>
          </View>
          <IconButton icon="close" label={t.clear} onPress={state.clear} />
        </Glass>
      ) : (
        <Button
          label={state.resolving ? t.resolving : t.scan}
          icon="qr-code"
          variant="secondary"
          busy={state.resolving}
          onPress={state.scan}
        />
      )}
      <FormAlert message={state.error} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.md },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    paddingLeft: spacing.lg,
    borderRadius: radius.lg,
  },
  texts: { flex: 1, gap: 2 },
});
