import type { ReactNode } from "react";
import { ActivityIndicator, RefreshControl, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { ListItem } from "@/components/list-item";
import { Screen } from "@/components/screen";
import { errorMessage } from "@/features/auth/error-message";
import { tr } from "@/messages/tr";
import { spacing, useColors } from "@/theme/theme";

export type Row = {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  note?: string;
  urgent?: boolean;
};

type Props = {
  title: string;
  emptyText: string;
  /** Shown under the title, such as tabs that switch the list. */
  header?: ReactNode;
  rows: Row[] | undefined;
  total: number;
  query: { error: unknown; isFetching: boolean; refetch: () => unknown };
  /** Makes each row a button that opens the record. */
  onOpen?: (id: string) => void;
  /** The rest of a long list, loaded while scrolling down. */
  more?: { has: boolean; loading: boolean; load: () => void };
};

/** A list page that tells loading, failed and empty apart; pulling down reads it again. */
export function RecordList(props: Props) {
  const { title, emptyText, header, rows, total, query, onOpen, more } = props;
  const colors = useColors();
  return (
    <Screen
      onEndReached={more?.has && !more.loading ? more.load : undefined}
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
      {header}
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
              <ListItem key={id} {...row} onPress={onOpen ? () => onOpen(id) : undefined} />
            ))}
          </View>
        ) : (
          <AppText color="textMuted">{emptyText}</AppText>
        )
      ) : query.error ? null : (
        <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
      )}
      {more?.loading ? (
        <ActivityIndicator
          accessibilityLabel={tr.myReports.loadingMore}
          color={colors.primaryText}
        />
      ) : null}
    </Screen>
  );
}
