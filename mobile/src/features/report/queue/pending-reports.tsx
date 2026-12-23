import { getListMyReportsQueryKey, getSearchReportsQueryKey } from "@isg/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { FormAlert } from "@/components/form-alert";
import { useUser } from "@/features/auth/auth-provider";
import { dateTime } from "@/lib/format";
import { tr } from "@/messages/tr";
import { spacing } from "@/theme/theme";

import { refusalMessage } from "../submit";
import type { QueuedReport } from "./db";
import { discardQueued, retryQueued } from "./queue";
import { useQueuedReports } from "./use-queued-reports";

/** Reports written on this phone that have not reached the server yet; nothing when there are none. */
export function PendingReports() {
  const userId = useUser()?.id;
  const reports = useQueuedReports(userId);
  if (!userId || reports.length === 0) {
    return null;
  }
  return (
    <View style={styles.list}>
      <AppText variant="heading">{tr.report.queue.title}</AppText>
      {reports.map((report) => (
        <PendingReport key={report.key} entry={report} userId={userId} />
      ))}
    </View>
  );
}

function PendingReport({ entry, userId }: { entry: QueuedReport; userId: string }) {
  const t = tr.report.queue;
  const queryClient = useQueryClient();
  const [unreached, setUnreached] = useState(false);
  const sending = entry.state === "sending";
  const failed = entry.state === "failed";

  async function sendNow() {
    setUnreached(false);
    const outcome = await retryQueued(entry.key, userId);
    if (outcome.status === "sent") {
      void queryClient.invalidateQueries({ queryKey: getListMyReportsQueryKey() });
      void queryClient.invalidateQueries({ queryKey: getSearchReportsQueryKey() });
    } else {
      setUnreached(outcome.status === "waiting");
    }
  }

  const discard = () =>
    Alert.alert(t.discardTitle, t.discardBody, [
      { text: t.keep, style: "cancel" },
      { text: t.discard, style: "destructive", onPress: () => void discardQueued(entry.key) },
    ]);

  return (
    <Card>
      <Badge label={sending ? t.sending : failed ? t.failed : t.pending} />
      <AppText numberOfLines={2}>{entry.report.description}</AppText>
      <AppText variant="caption" color="textMuted">
        {[
          tr.report.types[entry.report.type].label,
          dateTime(new Date(entry.createdAt).toISOString()),
          t.files(entry.media.length),
        ].join(" · ")}
      </AppText>
      <FormAlert
        message={failed ? refusalMessage(entry.errorCode) : unreached ? t.unreached : null}
      />
      <View style={styles.buttons}>
        <View style={styles.button}>
          <Button label={t.sendNow} icon="refresh" busy={sending} onPress={() => void sendNow()} />
        </View>
        <View style={styles.button}>
          <Button
            label={t.discard}
            icon="trash"
            variant="secondary"
            disabled={sending}
            onPress={discard}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  // Wraps into two rows when large text needs the room.
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  button: { flexGrow: 1, flexBasis: 140 },
});
