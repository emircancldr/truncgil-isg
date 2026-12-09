package com.truncgil.isg.analytics.application;

import java.time.Instant;
import java.util.List;

/** Response bodies of the dashboard (implementation plan, FR-RPR-01). */
public final class DashboardViews {

    private DashboardViews() {
    }

    /**
     * Key figures. Open and overdue counts are taken now; the others cover the period.
     *
     * @param avgResponseMinutes from opening to the start of work, for work started in the period
     * @param avgResolutionMinutes from opening to the repair, for work resolved in the period
     * @param onTimeRate share of the work resolved in the period before its resolution due date,
     *     between 0 and 1; null when nothing was resolved
     */
    public record Summary(Instant from, Instant to, long open, long overdue, long opened,
            long resolved, long closed, Double avgResponseMinutes, Double avgResolutionMinutes,
            Double onTimeRate, Distributions distributions) {
    }

    /** Work orders opened in the period, broken down five ways, largest first. */
    public record Distributions(List<Slice> byUnit, List<Slice> byLocation,
            List<Slice> byCategory, List<Slice> byPriority, List<Slice> byStatus) {
    }

    /**
     * @param key id of the unit, location or category, or the priority or status code; null for
     *     work orders without a location or category
     */
    public record Slice(String key, String label, long count) {
    }

    /** One point of a trend series: what happened between {@code start} and the next point. */
    public record TrendPoint(Instant start, long reported, long opened, long resolved,
            long resolvedOnTime, long closed) {
    }

    public record Trends(Instant from, Instant to, String interval, List<TrendPoint> points) {
    }
}
