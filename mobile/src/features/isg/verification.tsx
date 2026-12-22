import { ApiError, useGetReport, useGetWorkOrder } from "@isg/api-client";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { IconButton } from "@/components/icon-button";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

import { VerificationBody } from "./verification-body";

type Props = { id: string; onBack: () => void };

/** A finished repair as the specialist checks it (UAT-06); pulling down reads it again. */
export function Verification({ id, onBack }: Props) {
  const colors = useColors();
  const t = tr.isg.verify;
  const query = useGetWorkOrder(id);
  const workOrder = query.data?.data;
  const origin = workOrder?.reports?.find((r) => r.linkType === "ORIGIN")?.reportId;
  const report = useGetReport(origin ?? "", { query: { enabled: Boolean(origin) } });

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={query.isFetching && workOrder !== undefined}
          onRefresh={() => {
            void query.refetch();
            if (origin) void report.refetch();
          }}
          tintColor={colors.primaryText}
        />
      }
    >
      <View style={styles.header}>
        <IconButton icon="chevron-back" label={tr.tasks.task.back} onPress={onBack} />
        <AppText variant="title" style={styles.title}>
          {workOrder?.woNo ?? t.title}
        </AppText>
      </View>
      {workOrder?.id ? (
        <VerificationBody
          workOrder={{ ...workOrder, id: workOrder.id }}
          report={report.data?.data}
          reportLoading={Boolean(origin) && report.isPending}
          reportFailed={report.isError}
        />
      ) : query.error ? (
        <View style={styles.section}>
          <FormAlert
            message={
              query.error instanceof ApiError && query.error.status === 404
                ? t.notFound
                : t.loadError
            }
          />
          <Button
            label={query.isFetching ? tr.unreachable.retrying : tr.unreachable.retry}
            variant="secondary"
            busy={query.isFetching}
            onPress={() => void query.refetch()}
          />
        </View>
      ) : (
        <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1 },
  section: { gap: spacing.md },
});
