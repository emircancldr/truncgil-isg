import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, typography, useColors } from "@/theme/theme";

import { AppText } from "./app-text";
import { Glass } from "./glass/glass";

type Props = Omit<TextInputProps, "secureTextEntry" | "style"> & {
  label: string;
  hint?: string;
  /** Hides the text and adds a button that reveals it. */
  password?: boolean;
};

export function TextField({ label, hint, password = false, ...props }: Props) {
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  return (
    <View style={styles.field}>
      {/* The input carries the same label, so a screen reader need not stop here as well. */}
      <AppText variant="label" accessible={false}>
        {label}
      </AppText>
      {/* The outline is drawn around the glass: Liquid Glass ignores borders of its own. */}
      <View
        style={[styles.box, { borderColor: focused ? colors.primaryText : colors.inputBorder }]}
      >
        <Glass style={styles.glass} />
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          {...props}
          secureTextEntry={password && !revealed}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[styles.input, props.multiline ? styles.multiline : null, { color: colors.text }]}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? tr.login.hidePassword : tr.login.showPassword}
            onPress={() => setRevealed((value) => !value)}
            style={styles.reveal}
          >
            <Ionicons name={revealed ? "eye-off" : "eye"} size={22} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {hint ? (
        <AppText variant="caption" color="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  box: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: radius.md },
  glass: { ...StyleSheet.absoluteFill, borderRadius: radius.md - 1, borderWidth: 0 },
  input: {
    flex: 1,
    minHeight: TOUCH_TARGET,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.body.fontSize,
  },
  multiline: { minHeight: 132, textAlignVertical: "top" },
  reveal: {
    width: TOUCH_TARGET,
    minHeight: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
});
