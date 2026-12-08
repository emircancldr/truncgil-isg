package com.truncgil.isg.report.application;

import com.truncgil.isg.media.Attachments;
import com.truncgil.isg.report.ReportVisibility;
import com.truncgil.isg.report.application.ReportViews.ReportDetail;
import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import com.truncgil.isg.report.domain.HazardReport;
import com.truncgil.isg.report.domain.HazardReportRepository;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.shared.domain.NotFoundException;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Report lists and details. OHS specialists see every report; everyone else only their own,
 * and someone else's report answers 404 as if it did not exist.
 */
@Service
@Transactional(readOnly = true)
public class ReportQueryService implements ReportVisibility {

    static final String REVIEW_PERMISSION = "report.review";

    private final HazardReportRepository reports;
    private final ReportQueries queries;
    private final Attachments attachments;
    private final CurrentUserProvider currentUser;

    ReportQueryService(HazardReportRepository reports, ReportQueries queries,
            Attachments attachments, CurrentUserProvider currentUser) {
        this.reports = reports;
        this.queries = queries;
        this.attachments = attachments;
        this.currentUser = currentUser;
    }

    /** All reports; the endpoint is limited to users with {@code report.review}. */
    public Page<ReportSummary> search(ReportFilter filter, Pageable pageable) {
        return queries.search(filter, pageable);
    }

    public Page<ReportSummary> mine(Pageable pageable) {
        return queries.search(ReportFilter.ofReporter(currentUser.require().id()), pageable);
    }

    public ReportDetail get(UUID id) {
        CurrentUser user = currentUser.require();
        HazardReport report = reports.findById(id)
                .filter(r -> visible(r, user))
                .orElseThrow(() -> new NotFoundException("Report", id));
        return ReportDetail.of(report, attachments.forReport(id));
    }

    @Override
    public boolean isVisible(UUID reportId, CurrentUser user) {
        return reports.findById(reportId).filter(r -> visible(r, user)).isPresent();
    }

    private static boolean visible(HazardReport report, CurrentUser user) {
        return report.getReporterId().equals(user.id()) || user.has(REVIEW_PERMISSION);
    }
}
