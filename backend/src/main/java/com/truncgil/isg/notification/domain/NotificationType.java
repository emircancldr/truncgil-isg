package com.truncgil.isg.notification.domain;

/**
 * What a notification is about, and whether it also goes out as push (implementation plan,
 * section 5.6). Every notification is shown in the app; e-mail follows the system setting.
 */
public enum NotificationType {

    REPORT_SUBMITTED(true),
    REPORT_REJECTED(true),
    REPORT_CLOSED(true),
    WORK_ORDER_CREATED(true),
    WORK_ORDER_REROUTED(true),
    WORK_ORDER_ASSIGNED(true),
    WORK_ORDER_RETURNED(false),
    WORK_ORDER_RESOLVED(false),
    WORK_ORDER_REOPENED(true),
    SLA_THRESHOLD(true),
    COMMENT_ADDED(false);

    private final boolean push;

    NotificationType(boolean push) {
        this.push = push;
    }

    public boolean push() {
        return push;
    }
}
