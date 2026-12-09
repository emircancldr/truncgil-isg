package com.truncgil.isg.analytics.application;

import com.truncgil.isg.analytics.application.MapViews.Feature;
import com.truncgil.isg.analytics.application.MapViews.HeatPoint;
import com.truncgil.isg.analytics.application.MapViews.WorkOrderPin;
import com.truncgil.isg.analytics.domain.Period;
import java.time.Instant;
import java.util.List;

/** Map layers in SQL with PostGIS. */
public interface MapQueries {

    /**
     * Work orders with a position: the point of the original report, else a point inside the
     * location area. Without a status only open work is listed. At most {@code limit} rows.
     */
    List<Feature<WorkOrderPin>> workOrders(AnalyticsScope scope, String status, String priority,
            Instant now, int limit);

    /** Reports of the period, rejected ones excluded, merged on a grid; at most {@code limit}. */
    List<Feature<HeatPoint>> heatmap(AnalyticsScope scope, Period period, int limit);
}
