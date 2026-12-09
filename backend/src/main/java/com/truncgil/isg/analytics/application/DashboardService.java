package com.truncgil.isg.analytics.application;

import com.truncgil.isg.analytics.application.DashboardQueries.Totals;
import com.truncgil.isg.analytics.application.DashboardViews.Distributions;
import com.truncgil.isg.analytics.application.DashboardViews.Slice;
import com.truncgil.isg.analytics.application.DashboardViews.Summary;
import com.truncgil.isg.analytics.application.DashboardViews.Trends;
import com.truncgil.isg.analytics.domain.Period;
import com.truncgil.isg.analytics.domain.TrendInterval;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Dashboard figures and trends within the caller's analytics scope. */
@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final DashboardQueries queries;
    private final AnalyticsAccess access;
    private final AnalyticsSettings settings;
    private final Clock clock;

    DashboardService(DashboardQueries queries, AnalyticsAccess access, AnalyticsSettings settings,
            Clock clock) {
        this.queries = queries;
        this.access = access;
        this.settings = settings;
        this.clock = clock;
    }

    public Summary summary(Instant from, Instant to, UUID unitId) {
        AnalyticsScope scope = access.scope(unitId);
        Instant now = clock.instant();
        Period period = Period.of(from, to, now);
        Totals t = queries.totals(scope, period, now);
        Map<String, List<Slice>> slices = queries.distributions(scope, period);
        Distributions distributions = new Distributions(slices(slices, "UNIT"),
                slices(slices, "LOCATION"), slices(slices, "CATEGORY"),
                slices(slices, "PRIORITY"), slices(slices, "STATUS"));
        Double onTimeRate = t.resolved() == 0 ? null : (double) t.resolvedOnTime() / t.resolved();
        return new Summary(period.from(), period.to(), t.open(), t.overdue(), t.opened(),
                t.resolved(), t.closed(), t.avgResponseMinutes(), t.avgResolutionMinutes(),
                onTimeRate, distributions);
    }

    public Trends trends(Instant from, Instant to, UUID unitId, TrendInterval interval) {
        AnalyticsScope scope = access.scope(unitId);
        Period period = Period.of(from, to, clock.instant());
        return new Trends(period.from(), period.to(), interval.name(),
                queries.trend(scope, period, interval, settings.zone()));
    }

    private static List<Slice> slices(Map<String, List<Slice>> slices, String dimension) {
        return slices.getOrDefault(dimension, List.of());
    }
}
