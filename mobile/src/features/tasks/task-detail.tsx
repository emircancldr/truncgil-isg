import { ApiError, useGetWorkOrder } from "@isg/api-client";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { IconButton } from "@/components/icon-button";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

import { TaskBody } from "./task-body";

type Props = { id: string; onBack: () => void };

/** One work order as the person doing it sees it; pulling down reads it again. */
export function TaskDetail({ id, onBack }: Props) {
  const colors = useColors();
  const t = tr.tasks.task;
  const query = useGetWorkOrder(id);
  const task = query.data?.data;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={query.isFetching && task !== undefined}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primaryText}
        />
      }
    >
      <View style={styles.header}>
        <IconButton icon="chevron-back" label={t.back} onPress={onBack} />
        <AppText variant="title" style={styles.title}>
          {task?.woNo ?? tr.tabs.myTasks}
        </AppText>
      </View>
      {task?.id ? (
        <TaskBody task={{ ...task, id: task.id }} />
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
