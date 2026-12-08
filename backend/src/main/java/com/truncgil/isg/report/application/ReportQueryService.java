package com.truncgil.isg.report.application;

import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.report.ReportContacts;
import com.truncgil.isg.report.ReportVisibility;
import com.truncgil.isg.report.application.ReportViews.ReportDetail;
import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.shared.application.AuditTrail;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Report lists and details. OHS specialists see every report; everyone else only their own,
 * and someone else's report answers 404 as if it did not exist. Such attempts are written to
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

    ReportQueryService(HazardReportRepository reports, ReportQueries queries,
            Attachments attachments, CurrentUserProvider currentUser, AuditTrail audit) {
        this.reports = reports;
        this.queries = queries;
        this.attachments = attachments;
        this.currentUser = currentUser;
        this.audit = audit;
    }

    /** All reports; the endpoint is limited to users with {@code report.review}. */
    public Page<ReportSummary> search(ReportFilter filter, Pageable pageable) {
        return queries.search(filter, pageable);
    }

    public Page<ReportSummary> mine(Pageable pageable) {
        return queries.search(ReportFilter.ofReporter(currentUser.require().id()), pageable);
    }

    public ReportDetail get(UUID id) {
        return ReportDetail.of(loadVisible(id, currentUser.require()), attachments.forReport(id));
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

    private static boolean visible(HazardReport report, CurrentUser user) {
        return report.getReporterId().equals(user.id()) || user.has(REVIEW_PERMISSION);
    }
}
