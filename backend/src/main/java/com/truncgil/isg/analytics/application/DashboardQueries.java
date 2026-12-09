package com.truncgil.isg.analytics.application;

import com.truncgil.isg.analytics.application.DashboardViews.Slice;
import com.truncgil.isg.analytics.application.DashboardViews.TrendPoint;
import com.truncgil.isg.analytics.domain.Period;
import com.truncgil.isg.analytics.domain.TrendInterval;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

/** Dashboard aggregates in SQL over the work order and report tables. */
public interface DashboardQueries {

    /** Key figures without the distributions. */
    Totals totals(AnalyticsScope scope, Period period, Instant now);

    /** Slices per dimension (UNIT, LOCATION, CATEGORY, PRIORITY, STATUS), largest first. */
    Map<String, List<Slice>> distributions(AnalyticsScope scope, Period period);

    /** One point per interval from the start of the period, empty intervals included. */
    List<TrendPoint> trend(AnalyticsScope scope, Period period, TrendInterval interval,
            ZoneId zone);

    record Totals(long open, long overdue, long opened, long resolved, long resolvedOnTime,
            long closed, Double avgResponseMinutes, Double avgResolutionMinutes) {
    }
}
