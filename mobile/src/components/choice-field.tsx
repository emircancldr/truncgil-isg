import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { AppText } from "./app-text";
import { Button } from "./button";
import { FormAlert } from "./form-alert";
import { Backdrop } from "./glass/backdrop";
import { Glass } from "./glass/glass";
import { IconButton } from "./icon-button";
import { TextField } from "./text-field";

export type Choice = { id: string; title: string; subtitle?: string };

type Props = {
  label: string;
  /** Shown while nothing is chosen. */
  placeholder: string;
  searchLabel: string;
  value?: Choice;
  onChange: (choice: Choice | undefined) => void;
  choices: Choice[];
  query: string;
  onQuery: (query: string) => void;
  /** Stands in for an empty list, such as "type two letters". */
  emptyText: string;
  /** Set when the list could not be read, so that it is not taken for an empty one. */
  onRetry?: () => void;
  /** False for a required field, which can only be changed, not emptied. */
  clearable?: boolean;
};

/** A field whose value is picked from a searchable list that opens over the page. */
export function ChoiceField(props: Props) {
  const { label, placeholder, value, onChange, clearable = true } = props;
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    props.onQuery("");
  };
  return (
    <View style={styles.field}>
      <AppText variant="label" accessible={false}>
        {label}
      </AppText>
      <View style={[styles.box, { borderColor: colors.inputBorder }]}>
        <Glass style={styles.glass} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value?.title ?? placeholder}`}
          onPress={() => setOpen(true)}
          style={styles.value}
        >
          <AppText color={value ? "text" : "textMuted"} style={styles.grow}>
            {value?.title ?? placeholder}
          </AppText>
          {value && clearable ? null : (
            <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
          )}
        </Pressable>
        {value && clearable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${tr.choice.clear}`}
            onPress={() => onChange(undefined)}
            style={styles.clear}
          >
            <Ionicons name="close-circle" size={22} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}
      >
        <ChoiceList
          {...props}
          onClose={close}
          onPick={(choice) => {
            onChange(choice);
            close();
          }}
        />
      </Modal>
    </View>
  );
}

type ListProps = Props & { onClose: () => void; onPick: (choice: Choice) => void };

function ChoiceList({ label, searchLabel, choices, query, onQuery, ...props }: ListProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.sheet, { backgroundColor: colors.background }]}>
      <Backdrop />
      <View style={styles.header}>
        <AppText variant="heading" style={styles.grow}>
          {label}
        </AppText>
        <IconButton icon="close" label={tr.choice.close} onPress={props.onClose} />
      </View>
      <View style={styles.search}>
        <TextField label={searchLabel} value={query} onChangeText={onQuery} />
      </View>
      <FlatList
        data={choices}
        keyExtractor={(choice) => choice.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing.xl }]}
        ListEmptyComponent={
          props.onRetry ? (
            <View style={styles.failed}>
              <FormAlert message={tr.choice.loadError} />
              <Button label={tr.unreachable.retry} variant="secondary" onPress={props.onRetry} />
            </View>
          ) : (
            <AppText color="textMuted">{props.emptyText}</AppText>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: item.id === props.value?.id }}
            onPress={() => props.onPick(item)}
          >
            <Glass still style={styles.row}>
              <AppText variant="label">{item.title}</AppText>
              {item.subtitle ? (
                <AppText variant="caption" color="textMuted">
                  {item.subtitle}
                </AppText>
              ) : null}
            </Glass>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  grow: { flex: 1 },
  box: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: radius.md },
  glass: { ...StyleSheet.absoluteFill, borderRadius: radius.md - 1, borderWidth: 0 },
  value: {
    flex: 1,
    minHeight: TOUCH_TARGET,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  clear: {
    width: TOUCH_TARGET,
    minHeight: TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: { flex: 1 },
  failed: { gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.xl },
  search: { paddingHorizontal: spacing.xl },
  list: { padding: spacing.xl, gap: spacing.sm },
  row: {
    minHeight: TOUCH_TARGET,
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
});
