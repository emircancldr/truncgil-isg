package com.truncgil.isg.report.application;

import com.truncgil.isg.report.application.ReportViews.ReportSummary;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/** Report list as a read model. Implemented with SQL in the infrastructure layer. */
public interface ReportQueries {

    /** Newest first. */
    Page<ReportSummary> search(ReportFilter filter, Pageable pageable);
}
