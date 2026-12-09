package com.truncgil.isg.analytics.application;

import com.truncgil.isg.analytics.application.MapViews.Feature;
import com.truncgil.isg.analytics.application.MapViews.FeatureCollection;
import com.truncgil.isg.analytics.application.MapViews.HeatPoint;
import com.truncgil.isg.analytics.application.MapViews.WorkOrderPin;
import com.truncgil.isg.analytics.domain.Period;
import com.truncgil.isg.shared.domain.BusinessRuleException;
import com.truncgil.isg.shared.domain.Priority;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Map layers within the caller's analytics scope. */
@Service
@Transactional(readOnly = true)
public class MapService {

    static final int MAX_PINS = 2000;
    static final int MAX_HEAT_POINTS = 5000;

    private final MapQueries queries;
    private final AnalyticsAccess access;
    private final Clock clock;

    MapService(MapQueries queries, AnalyticsAccess access, Clock clock) {
        this.queries = queries;
        this.access = access;
        this.clock = clock;
    }

    /** @param status a work order status; null lists the open ones */
    public FeatureCollection<WorkOrderPin> workOrders(String status, Priority priority,
            UUID unitId) {
        if (status != null && !Labels.isStatus(status)) {
            throw new BusinessRuleException("INVALID_STATUS", "Unknown work order status.");
        }
        List<Feature<WorkOrderPin>> pins = queries.workOrders(access.scope(unitId), status,
                priority == null ? null : priority.name(), clock.instant(), MAX_PINS + 1);
        return collection(pins, MAX_PINS);
    }

    public FeatureCollection<HeatPoint> heatmap(Instant from, Instant to, UUID unitId) {
        AnalyticsScope scope = access.scope(unitId);
        Period period = Period.of(from, to, clock.instant());
        return collection(queries.heatmap(scope, period, MAX_HEAT_POINTS + 1), MAX_HEAT_POINTS);
    }

    private static <P> FeatureCollection<P> collection(List<Feature<P>> features, int max) {
        boolean truncated = features.size() > max;
        return FeatureCollection.of(truncated ? features.subList(0, max) : features, truncated);
    }
}
