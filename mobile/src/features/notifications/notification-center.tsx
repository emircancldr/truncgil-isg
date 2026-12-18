import {
  getGetUnreadNotificationCountQueryKey,
  getListNotificationsQueryKey,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationView,
} from "@isg/api-client";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Glass } from "@/components/glass/glass";
import { Screen } from "@/components/screen";
import { tr } from "@/messages/tr";
import { radius, spacing, TOUCH_TARGET, useColors } from "@/theme/theme";

import { NotificationRow } from "./notification-row";
import { notificationTarget } from "./target";
import { useUnreadCount } from "./use-unread";

const PAGE = 20;
type Filter = "all" | "unread";

type Props = { onOpenReport: (id: string) => void };

/**
 * Every notification of the user, newest first: opening one marks it read and shows its
 * report, and all can be marked read at once (UAT-09).
 */
export function NotificationCenter({ onOpenReport }: Props) {
  const colors = useColors();
  const t = tr.notifications;
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const unread = filter === "unread";
  const count = useUnreadCount();

  const list = useInfiniteQuery({
    queryKey: [...getListNotificationsQueryKey({ unread }), "pages"],
    queryFn: ({ pageParam, signal }) =>
      listNotifications({ unread, before: pageParam, limit: PAGE }, { signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.data.nextCursor ?? undefined,
  });
  const items = list.data?.pages.flatMap((page) => page.data.items ?? []);

  const reload = () =>
    Promise.all(
      [getGetUnreadNotificationCountQueryKey(), getListNotificationsQueryKey()].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
  const readOne = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSettled: reload,
  });
  const readAll = useMutation({ mutationFn: () => markAllNotificationsRead(), onSettled: reload });

  function open(n: NotificationView) {
    if (n.id && !n.readAt) {
      readOne.mutate(n.id);
    }
    const report = notificationTarget(n);
    if (report) {
      onOpenReport(report);
    }
  }

  return (
    <Screen
      onEndReached={
        list.hasNextPage && !list.isFetchingNextPage ? () => void list.fetchNextPage() : undefined
      }
      refreshControl={
        <RefreshControl
          refreshing={list.isRefetching && !list.isFetchingNextPage}
          onRefresh={() => void list.refetch()}
          tintColor={colors.primaryText}
        />
      }
    >
      <View style={styles.header}>
        <AppText variant="title">{t.title}</AppText>
        <AppText color="textMuted" accessibilityLiveRegion="polite">
          {t.unreadCount(count)}
        </AppText>
      </View>
      <View accessibilityRole="tablist" accessibilityLabel={t.filter}>
        <Glass style={styles.tabs}>
          {(["all", "unread"] as const).map((value) => {
            const selected = filter === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setFilter(value)}
                style={[styles.tab, selected ? { backgroundColor: colors.primary } : null]}
              >
                <AppText variant="label" color={selected ? "onPrimary" : "text"}>
                  {t.tabs[value]}
                </AppText>
              </Pressable>
            );
          })}
        </Glass>
      </View>
      {count > 0 ? (
        <Button
          label={t.readAll}
          icon="checkmark-done"
          variant="secondary"
          busy={readAll.isPending}
          onPress={() => readAll.mutate()}
        />
      ) : null}
      {list.isError ? (
        <View style={styles.list}>
          <FormAlert message={t.loadError} />
          <Button
            label={list.isFetching ? tr.unreachable.retrying : tr.unreachable.retry}
            variant="secondary"
            busy={list.isFetching}
            onPress={() => void list.refetch()}
          />
        </View>
      ) : null}
      {items ? (
        items.length ? (
          <View style={styles.list}>
            {items.map((n) => (
              <NotificationRow key={n.id} notification={n} onPress={() => open(n)} />
            ))}
          </View>
        ) : (
          <AppText color="textMuted">{t.empty[filter]}</AppText>
        )
      ) : list.isError ? null : (
        <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
      )}
      {list.isFetchingNextPage ? (
        <ActivityIndicator accessibilityLabel={tr.lists.loading} color={colors.primaryText} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  tabs: { flexDirection: "row", padding: spacing.xs, borderRadius: radius.pill },
  tab: {
    flex: 1,
    minHeight: TOUCH_TARGET - spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  list: { gap: spacing.md },
});
