import type { MapPin } from "@isg/api-client/map";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Glass } from "@/components/glass/glass";
import { IconButton } from "@/components/icon-button";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { radius, spacing } from "@/theme/theme";

type Props = { pin: MapPin; onOpen: (id: string) => void; onClose: () => void };

/** The floating summary of the picked work order. */
export function PinCard({ pin, onOpen, onClose }: Props) {
  const due = dateTime(pin.resolutionDueAt);
  const status = tr.workOrderStatus[pin.status ?? ""];
  const resolved = pin.status === "RESOLVED";
  return (
    <Glass style={styles.card}>
      <View style={styles.header}>
        <View style={styles.title}>
          <AppText variant="caption" color="textMuted">
            {pin.woNo}
          </AppText>
          <AppText variant="heading">{pin.title}</AppText>
        </View>
        <IconButton icon="close" label={tr.isg.map.close} onPress={onClose} />
      </View>
      {status ? <Badge label={status} /> : null}
      <AppText color="textMuted">
        {[tr.tasks.priority[pin.priority ?? ""], pin.unitName].filter(Boolean).join(" · ")}
      </AppText>
      {due ? (
        <AppText color={pin.overdue ? "danger" : "textMuted"}>
          {pin.overdue ? tr.tasks.due.overdue(due) : tr.tasks.due.resolution(due)}
        </AppText>
      ) : null}
      <Button
        label={resolved ? tr.isg.verify.open : tr.isg.map.open}
        icon={resolved ? "checkmark-done" : "open-outline"}
        onPress={() => onOpen(pin.id)}
      />
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  title: { flex: 1, gap: 2 },
});
