package com.truncgil.isg.analytics.api;

import com.truncgil.isg.analytics.application.DashboardService;
import com.truncgil.isg.analytics.application.DashboardViews.Summary;
import com.truncgil.isg.analytics.application.DashboardViews.Trends;
import com.truncgil.isg.analytics.domain.TrendInterval;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Dashboard figures. OHS specialists and executives see every unit, unit managers their own
 * units. The period defaults to the last 30 days and may span at most 366 days.
 */
@RestController
@RequestMapping("/api/v1/dashboard")
@PreAuthorize(AnalyticsPermissions.ANY)
@Tag(name = "Dashboard")
class DashboardController {

    private final DashboardService service;

    DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/summary")
    @Operation(operationId = "getDashboardSummary",
            summary = "Open and overdue work, average response and resolution times, "
            + "on-time rate and distributions by unit, location, category, priority and status")
    Summary summary(@RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) UUID unitId) {
        return service.summary(from, to, unitId);
    }

    @GetMapping("/trends")
    @Operation(operationId = "getDashboardTrends",
            summary = "Reports, opened, resolved and closed work per day, week or month",
            description = "Points start at midnight in the plant's time zone (Europe/Istanbul).")
    Trends trends(@RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(required = false) UUID unitId,
            @RequestParam(defaultValue = "DAY") TrendInterval interval) {
        return service.trends(from, to, unitId, interval);
    }
}
