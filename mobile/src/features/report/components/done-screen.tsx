import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Glass } from "@/components/glass/glass";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

type Props = { reportNo: string; onAnother: () => void; onClose: () => void };

/** Tells that the report is saved, with the number to ask about it. */
export function DoneScreen({ reportNo, onAnother, onClose }: Props) {
  const colors = useColors();
  const t = tr.report.done;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${t.title}. ${t.body(reportNo)}`);
  }, [t, reportNo]);

  return (
    <Screen centered>
      <View style={styles.message}>
        <Glass primary style={styles.mark}>
          <Ionicons name="checkmark" size={48} color={colors.onPrimary} />
        </Glass>
        <AppText variant="title" style={styles.text}>
          {t.title}
        </AppText>
        <AppText style={styles.text}>{t.body(reportNo)}</AppText>
      </View>
      <View style={styles.buttons}>
        <Button label={t.home} onPress={onClose} />
        <Button label={t.another} variant="secondary" icon="add" onPress={onAnother} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { alignItems: "center", gap: spacing.lg },
  mark: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { textAlign: "center" },
  buttons: { gap: spacing.md },
});
