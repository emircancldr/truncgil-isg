import {
  getGetReportQueryKey,
  getGetReportTimelineQueryKey,
  getGetUnreadNotificationCountQueryKey,
  getGetWorkOrderQueryKey,
  getGetWorkOrderTimelineQueryKey,
  getListMyReportsQueryKey,
  getListMyTeamsQueryKey,
  getListNotificationsQueryKey,
  getListReportCommentsQueryKey,
  getListWorkOrderCommentsQueryKey,
  getSearchReportsQueryKey,
  getSearchWorkOrdersQueryKey,
  type NotificationView,
} from "@isg/api-client";
import type { QueryKey } from "@tanstack/react-query";

/** The badge and the notification center. */
export const inboxKeys: readonly QueryKey[] = [
  getGetUnreadNotificationCountQueryKey(),
  getListNotificationsQueryKey(),
];

/**
 * A notification means its record changed: reload the record, its history and the lists it
 * appears in, so open screens follow without a refresh.
 */
export function changedKeys(notification: NotificationView): readonly QueryKey[] {
  const { reportId, workOrderId } = notification;
  return [
    ...inboxKeys,
    getSearchWorkOrdersQueryKey(),
    getSearchReportsQueryKey(),
    getListMyReportsQueryKey(),
    getListMyTeamsQueryKey(),
    ...(workOrderId
      ? [
          getGetWorkOrderQueryKey(workOrderId),
          getGetWorkOrderTimelineQueryKey(workOrderId),
          getListWorkOrderCommentsQueryKey(workOrderId),
        ]
      : []),
    ...(reportId
      ? [
          getGetReportQueryKey(reportId),
          getGetReportTimelineQueryKey(reportId),
          getListReportCommentsQueryKey(reportId),
        ]
      : []),
  ];
}
