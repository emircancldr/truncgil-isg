package com.truncgil.isg.notification.application;

import com.truncgil.isg.notification.domain.NotificationType;
import com.truncgil.isg.report.ReportClosed;
import com.truncgil.isg.report.ReportRejected;
import com.truncgil.isg.report.ReportSubmitted;
import com.truncgil.isg.user.UserDirectory;
import java.util.List;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Report events to notifications (implementation plan, section 5.6): new reports go to the OHS
 * specialists, rejections and closures to the employee who reported.
 */
@Component
class ReportNotifications {

    static final String REVIEW_PERMISSION = "report.review";

    private final Notifier notifier;
    private final UserDirectory directory;

    ReportNotifications(Notifier notifier, UserDirectory directory) {
        this.notifier = notifier;
        this.directory = directory;
    }

    @ApplicationModuleListener
    void on(ReportSubmitted e) {
        notifier.send(directory.activeUsersWithPermission(REVIEW_PERMISSION), e.reporterId(),
                Message.aboutReport(NotificationType.REPORT_SUBMITTED,
                        "Yeni bildirim " + e.reportNo(),
                        "Değerlendirmenizi bekleyen yeni bir İSG bildirimi var.", e.reportId()));
    }

    @ApplicationModuleListener
    void on(ReportRejected e) {
        notifier.send(List.of(e.reporterId()), null,
                Message.aboutReport(NotificationType.REPORT_REJECTED,
                        e.reportNo() + " reddedildi", "Gerekçe: " + e.reason(), e.reportId()));
    }

    @ApplicationModuleListener
    void on(ReportClosed e) {
        notifier.send(List.of(e.reporterId()), null,
                Message.aboutReport(NotificationType.REPORT_CLOSED, e.reportNo() + " kapatıldı",
                        "Bildiriminiz üzerine açılan " + e.woNo()
                                + " iş emri tamamlandı ve İSG tarafından doğrulandı.",
                        e.reportId()));
    }
}
