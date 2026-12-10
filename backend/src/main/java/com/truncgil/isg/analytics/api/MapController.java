package com.truncgil.isg.analytics.api;

import com.truncgil.isg.analytics.application.MapService;
import com.truncgil.isg.analytics.application.MapViews.FeatureCollection;
import com.truncgil.isg.analytics.application.MapViews.HeatPoint;
import com.truncgil.isg.analytics.application.MapViews.WorkOrderPin;
import com.truncgil.isg.shared.domain.Priority;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Map layers as GeoJSON FeatureCollections with [longitude, latitude] points. */
@RestController
@RequestMapping("/api/v1/map")
@PreAuthorize(AnalyticsPermissions.ANY)
@Tag(name = "Map")
class MapController {

    private final MapService service;

    MapController(MapService service) {
        this.service = service;
    }

    @GetMapping("/work-orders")
    @Operation(operationId = "getWorkOrderMap",
            summary = "Work orders as points, open ones unless a status is given",
            description = "At most 2000 points; truncated=true means more matched.")
    FeatureCollection<WorkOrderPin> workOrders(@RequestParam(required = false) String status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) UUID unitId) {
        return service.workOrders(status, priority, unitId);
    }

    @GetMapping("/heatmap")
    @Operation(operationId = "getReportHeatmap",
            summary = "Report density of the period: nearby reports merged with a weight",
            description = "Rejected reports are left out. At most 5000 points.")
    FeatureCollection<HeatPoint> heatmap(@RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) UUID unitId) {
        return service.heatmap(from, to, unitId);
    }
}
