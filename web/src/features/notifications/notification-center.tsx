"use client";

import {
  getListNotificationsQueryKey,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  useGetMe,
  useGetUnreadNotificationCount,
  type NotificationView,
} from "@isg/api-client";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlarmClock, BellOff, CheckCheck, FileText, MessageSquare, Wrench } from "lucide-react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

import { GlassButton, GlassCard, GlassTabs } from "@/components/liquid-glass";
import { LoadError } from "@/components/load-error";
import { cn } from "@/lib/utils";

import { inboxKeys } from "./keys";
import { notificationHref } from "./targets";

const PAGE = 20;
type Filter = "all" | "unread";

/**
 * Every notification of the signed-in user, newest first (UAT-09): new ones stand out, opening
 * one marks it read and goes to its record, and all can be marked read at once. New ones arrive
 * over the live stream (NotificationLive), which reloads this list.
 */
export function NotificationCenter() {
  const t = useTranslations("notifications");
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const unread = filter === "unread";
  const me = useGetMe({ query: { staleTime: 5 * 60_000 } });
  const permissions = me.data?.data.permissions ?? [];
  const count = useGetUnreadNotificationCount().data?.data.count ?? 0;

  const list = useInfiniteQuery({
    queryKey: [...getListNotificationsQueryKey({ unread }), "pages"],
    queryFn: ({ pageParam, signal }) =>
      listNotifications({ unread, before: pageParam, limit: PAGE }, { signal }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.data.nextCursor ?? undefined,
  });
  const items = list.data?.pages.flatMap((page) => page.data.items ?? []) ?? [];

  const reload = () =>
    Promise.all(inboxKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  const readOne = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSettled: reload,
  });
  const readAll = useMutation({ mutationFn: () => markAllNotificationsRead(), onSettled: reload });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header className="flex animate-rise-in flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t("unreadCount", { count })}
            </p>
          </div>
          <GlassButton
            type="button"
            size="sm"
            icon={<CheckCheck aria-hidden />}
            disabled={count === 0 || readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            {t("readAll")}
          </GlassButton>
        </div>
        <GlassTabs<Filter>
          aria-label={t("filter")}
          value={filter}
          onValueChange={setFilter}
          size="md"
          className="w-full sm:w-fit [&>*]:flex-1"
          options={[
            { value: "all", label: t("tabs.all") },
            { value: "unread", label: t("tabs.unread") },
          ]}
        />
      </header>

      {list.isError ? (
        <LoadError
          message={t("loadError")}
          onRetry={() => void list.refetch()}
          retrying={list.isFetching}
        />
      ) : null}

      {list.isPending ? (
        <div className="flex flex-col gap-3" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-[22px] bg-foreground/5" />
          ))}
        </div>
      ) : list.isError && items.length === 0 ? null : items.length === 0 ? (
        <GlassCard className="flex animate-rise-in flex-col items-center gap-4 rounded-[28px] p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <BellOff className="size-7" aria-hidden />
          </span>
          <p className="text-muted-foreground">{t(`empty.${filter}`)}</p>
        </GlassCard>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((n) => (
            <li key={n.id}>
              <NotificationItem
                notification={n}
                href={notificationHref(n, permissions)}
                onOpen={() => {
                  if (n.id && !n.readAt) readOne.mutate(n.id);
                }}
              />
            </li>
          ))}
        </ul>
      )}

      {list.hasNextPage ? (
        <GlassButton
          type="button"
          size="md"
          disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
          className="self-center"
        >
          {t("loadMore")}
        </GlassButton>
      ) : null}
    </div>
  );
}

function TypeIcon({ type }: { type: NotificationView["type"] }) {
  const props = { className: "size-5", "aria-hidden": true } as const;
  if (type === "COMMENT_ADDED") return <MessageSquare {...props} />;
  if (type === "SLA_THRESHOLD") return <AlarmClock {...props} />;
  if (type?.startsWith("REPORT_")) return <FileText {...props} />;
  return <Wrench {...props} />;
}

function NotificationItem({
  notification: n,
  href,
  onOpen,
}: {
  notification: NotificationView;
  href: string | null;
  onOpen: () => void;
}) {
  const t = useTranslations("notifications");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const unread = !n.readAt;
  const body = (
    <GlassCard
      className={cn(
        "flex items-start gap-3.5 rounded-[22px] p-4 transition-transform duration-300",
        href && "group-hover:-translate-y-0.5",
        !unread && "opacity-75",
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-2xl",
          n.type === "SLA_THRESHOLD"
            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
            : "bg-accent text-accent-foreground",
        )}
      >
        <TypeIcon type={n.type} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className={cn("text-sm", unread ? "font-semibold" : "font-medium")}>{n.title}</span>
        {n.body ? <span className="text-sm text-muted-foreground">{n.body}</span> : null}
        {n.createdAt ? (
          <time dateTime={n.createdAt} className="text-xs text-muted-foreground">
            {format.relativeTime(new Date(n.createdAt), now)}
          </time>
        ) : null}
      </span>
      {unread ? (
        <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary">
          <span className="sr-only">{t("unread")}</span>
        </span>
      ) : null}
    </GlassCard>
  );
  const ring =
    "group block w-full rounded-[22px] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none";

  return href ? (
    <Link href={href} onClick={onOpen} className={ring}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} className={ring}>
      {body}
    </button>
  );
}
