package com.truncgil.isg.report.application;

import com.truncgil.isg.media.AttachmentInfo;
import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.media.MediaKind;
import com.truncgil.isg.report.ReportContacts;
import com.truncgil.isg.report.ReportVisibility;
import com.truncgil.isg.report.application.ReportViews.ReportClosure;
import com.truncgil.isg.report.application.ReportViews.ReportDetail;
import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.report.domain.ReportStatus;
import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import com.truncgil.isg.workorder.WorkOrderClosures;
import com.truncgil.isg.workorder.WorkOrderVisibility;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Report lists and details. OHS specialists see every report; everyone else their own and those
 * linked to a work order they may see (the unit repairing it), the latter without the reporter.
 * Any other report answers 404 as if it did not exist. Such attempts are written to
 * the audit log (implementation plan, section 13.2).
 */
@Service
@Transactional(readOnly = true)
public class ReportQueryService implements ReportVisibility, ReportContacts {

    static final String REVIEW_PERMISSION = "report.review";
    static final String AUDIT_ENTITY = "REPORT";

    private final HazardReportRepository reports;
    private final ReportQueries queries;
    private final Attachments attachments;
    private final CurrentUserProvider currentUser;
    private final AuditTrail audit;
    private final WorkOrderClosures closures;
    private final WorkOrderVisibility workOrders;

    ReportQueryService(HazardReportRepository reports, ReportQueries queries,
            Attachments attachments, CurrentUserProvider currentUser, AuditTrail audit,
            WorkOrderClosures closures, WorkOrderVisibility workOrders) {
        this.reports = reports;
        this.queries = queries;
        this.attachments = attachments;
        this.currentUser = currentUser;
        this.audit = audit;
        this.closures = closures;
        this.workOrders = workOrders;
    }

    /** All reports; the endpoint is limited to users with {@code report.review}. */
    public Page<ReportSummary> search(ReportFilter filter, Pageable pageable) {
        return queries.search(filter, pageable);
    }

    public Page<ReportSummary> mine(Pageable pageable) {
        return queries.search(ReportFilter.ofReporter(currentUser.require().id()), pageable);
    }

    /** One report; a closed one also says how it was resolved, with the repair photos. */
    public ReportDetail get(UUID id) {
        CurrentUser user = currentUser.require();
        HazardReport report = loadVisible(id, user);
        ReportDetail detail = ReportDetail.of(report, attachments.forReport(id), closure(report),
                queries.context(id));
        return ownOrReviewer(report, user) ? detail : detail.withoutReporter();
    }

    private ReportClosure closure(HazardReport report) {
        if (report.getStatus() != ReportStatus.CLOSED) {
            return null;
        }
        return closures.forReport(report.getId())
                .map(c -> new ReportClosure(c.woNo(), c.resolvedAt(), c.closedAt(),
                        c.resolutionNote(), photos(attachments.forWorkOrder(c.workOrderId()))))
                .orElse(null);
    }

    private static List<AttachmentInfo> photos(List<AttachmentInfo> all) {
        return all.stream().filter(a -> a.kind() == MediaKind.PHOTO).toList();
    }

    @Override
    public void requireVisible(UUID reportId, CurrentUser user) {
        loadVisible(reportId, user);
    }

    @Override
    public Optional<Contact> find(UUID reportId) {
        return reports.findById(reportId)
                .map(r -> new Contact(r.getId(), r.getReportNo(), r.getReporterId()));
    }

    private HazardReport loadVisible(UUID id, CurrentUser user) {
        HazardReport report = reports.findById(id)
                .orElseThrow(() -> new NotFoundException("Report", id));
        if (!visible(report, user)) {
            audit.accessDenied(AUDIT_ENTITY, id);
            throw new NotFoundException("Report", id);
        }
        return report;
    }

    private boolean visible(HazardReport report, CurrentUser user) {
        return ownOrReviewer(report, user) || workOrders.canSeeReport(report.getId(), user);
    }

    private static boolean ownOrReviewer(HazardReport report, CurrentUser user) {
        return report.getReporterId().equals(user.id()) || user.has(REVIEW_PERMISSION);
    }
}
