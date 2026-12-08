package com.truncgil.isg.notification.application;

import com.truncgil.isg.activity.CommentAdded;
import com.truncgil.isg.activity.CommentThreads;
import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.report.ReportContacts;
import com.truncgil.isg.user.UserDirectory;
import com.truncgil.isg.workorder.WorkOrderContacts;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * New comments to the people involved in the record, in the app only. For a report: the reporter
 * and earlier commenters. For a work order: the OHS specialist who opened it, the unit managers,
 * the assignee and earlier commenters. The author is never told about their own comment.
 */
@Component
class CommentNotifications {

    private static final String BODY = "Takip ettiğiniz kayda yeni bir yorum eklendi.";

    private final Notifier notifier;
    private final CommentThreads threads;
    private final ReportContacts reports;
    private final WorkOrderContacts workOrders;
    private final UserDirectory directory;

    CommentNotifications(Notifier notifier, CommentThreads threads, ReportContacts reports,
            WorkOrderContacts workOrders, UserDirectory directory) {
        this.notifier = notifier;
        this.threads = threads;
        this.reports = reports;
        this.workOrders = workOrders;
        this.directory = directory;
    }

    @ApplicationModuleListener
    void on(CommentAdded e) {
        Set<UUID> recipients = new HashSet<>(threads.commenterIds(e.reportId(), e.workOrderId()));
        if (e.reportId() != null) {
            reports.find(e.reportId()).ifPresent(r -> {
                recipients.add(r.reporterId());
                notifier.send(recipients, e.authorId(), Message.aboutReport(
                        NotificationType.COMMENT_ADDED, "Yeni yorum: " + r.reportNo(), BODY,
                        r.reportId()));
            });
            return;
        }
        workOrders.find(e.workOrderId()).ifPresent(w -> {
            recipients.add(w.openedBy());
            recipients.add(w.assigneeId());
            recipients.addAll(directory.activeUnitManagers(w.unitId()));
            notifier.send(recipients, e.authorId(), Message.aboutWorkOrder(
                    NotificationType.COMMENT_ADDED, "Yeni yorum: " + w.woNo(), BODY,
                    w.workOrderId()));
        });
    }
}
