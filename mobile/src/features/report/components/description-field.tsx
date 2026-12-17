import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { Glass } from "@/components/glass/glass";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { useDictation } from "../dictation/use-dictation";

const MAX_LENGTH = 2000;

type Props = { value: string; onChange: (value: string) => void };

/** The description, typed or spoken in Turkish. */
export function DescriptionField({ value, onChange }: Props) {
  const colors = useColors();
  const t = tr.report.details;
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const { supported, listening, interim, problem, start, stop } = useDictation((text) => {
    const before = latest.current.trimEnd();
    latest.current = `${before}${before ? " " : ""}${text}`.slice(0, MAX_LENGTH);
    onChange(latest.current);
  });
  const color = listening ? colors.onPrimary : colors.primaryText;

  return (
    <View style={styles.field}>
      <TextField
        label={t.description}
        placeholder={t.descriptionPlaceholder}
        value={value}
        onChangeText={onChange}
        maxLength={MAX_LENGTH}
        multiline
        autoCapitalize="sentences"
        autoCorrect
      />
      {listening ? (
        <AppText accessibilityLiveRegion="polite" color="textMuted" style={styles.interim}>
          {interim || t.listening}
        </AppText>
      ) : null}
      <View style={styles.row}>
        {supported ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={listening ? t.stopDictation : t.dictate}
            accessibilityState={{ selected: listening }}
            onPress={() => (listening ? stop() : void start())}
          >
            <Glass interactive primary={listening} style={styles.mic}>
              <Ionicons name={listening ? "stop" : "mic"} size={20} color={color} />
              <AppText variant="label" color={listening ? "onPrimary" : "text"}>
                {listening ? t.stopDictation : t.dictate}
              </AppText>
            </Glass>
          </Pressable>
        ) : null}
        <AppText variant="caption" color="textMuted" style={styles.count}>
          {`${value.length}/${MAX_LENGTH}`}
        </AppText>
      </View>
      {problem ? <Notice message={problem === "denied" ? t.micDenied : t.micFailed} /> : null}
      {problem === "denied" ? (
        <Button
          label={tr.report.media.openSettings}
          variant="secondary"
          onPress={() => void Linking.openSettings()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.md },
  interim: { fontStyle: "italic" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  mic: {
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  count: { flex: 1, textAlign: "right" },
});
