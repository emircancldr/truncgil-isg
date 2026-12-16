import { ActivityIndicator, RefreshControl, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { ListItem } from "@/components/list-item";
import { Screen } from "@/components/screen";
import { errorMessage } from "@/features/auth/error-message";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

export type Row = { id: string; title: string; subtitle: string; badge?: string };

type Props = {
  title: string;
  emptyText: string;
  rows: Row[] | undefined;
  total: number;
  query: { error: unknown; isFetching: boolean; refetch: () => unknown };
};

/** A list page that tells loading, failed and empty apart; pulling down reads it again. */
export function RecordList({ title, emptyText, rows, total, query }: Props) {
  const colors = useColors();
  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={query.isFetching && rows !== undefined}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primaryText}
        />
      }
    >
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title">{title}</AppText>
        {rows?.length ? (
          <AppText color="textMuted">{tr.lists.total(rows.length, total)}</AppText>
        ) : null}
      </View>
      {query.error ? (
        <View style={{ gap: spacing.md }}>
          <FormAlert message={errorMessage(query.error)} />
          <Button
            label={query.isFetching ? tr.unreachable.retrying : tr.unreachable.retry}
            busy={query.isFetching}
            variant="secondary"
            onPress={() => void query.refetch()}
          />
        </View>
      ) : null}
      {rows ? (
        rows.length ? (
          <View style={{ gap: spacing.md }}>
            {rows.map(({ id, ...row }) => (
              <ListItem key={id} {...row} />
            ))}
          </View>
        ) : (
          <AppText color="textMuted">{emptyText}</AppText>
        )
      ) : query.error ? null : (
        <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
      )}
    </Screen>
  );
}
