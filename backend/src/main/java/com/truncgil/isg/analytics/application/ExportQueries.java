package com.truncgil.isg.analytics.application;

import java.time.Instant;
import java.util.List;

/** Work order rows for the spreadsheet export. */
public interface ExportQueries {

    /** Matching work orders, newest first; at most {@code limit} rows. */
    List<ExportRow> workOrders(AnalyticsScope scope, ExportFilter filter, Instant now, int limit);
}
