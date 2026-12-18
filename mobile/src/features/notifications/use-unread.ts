import { useGetUnreadNotificationCount } from "@isg/api-client";

/**
 * How many notifications wait to be read, for the tab badge. Asked again every minute and when
 * the app comes back to the front; push notifications will tell it at once later.
 */
export function useUnreadCount(): number {
  const { data } = useGetUnreadNotificationCount({ query: { refetchInterval: 60_000 } });
  return data?.data.count ?? 0;
}

/** The badge text: none for zero, "99+" past 99. */
export const badgeText = (count: number) =>
  count === 0 ? undefined : count > 99 ? "99+" : String(count);
