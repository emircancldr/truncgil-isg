package com.truncgil.isg.analytics.application;

import com.truncgil.isg.shared.domain.BusinessRuleException;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Filtered work order lists as Excel files (implementation plan, FR-RPR-03). */
@Service
@Transactional(readOnly = true)
public class WorkOrderExportService {

    static final int MAX_ROWS = 10_000;

    private final ExportQueries queries;
    private final WorkOrderSheet sheet;
    private final AnalyticsAccess access;
    private final AnalyticsSettings settings;
    private final Clock clock;

    WorkOrderExportService(ExportQueries queries, WorkOrderSheet sheet, AnalyticsAccess access,
            AnalyticsSettings settings, Clock clock) {
        this.queries = queries;
        this.sheet = sheet;
        this.access = access;
        this.settings = settings;
        this.clock = clock;
    }

    /**
     * @throws BusinessRuleException {@code EXPORT_TOO_LARGE} above 10 000 rows, so the filters
     *     must be narrowed instead of silently cutting the list
     */
    public byte[] export(ExportFilter filter, UUID unitId) {
        if (filter.status() != null && !Labels.isStatus(filter.status())) {
            throw new BusinessRuleException("INVALID_STATUS", "Unknown work order status.");
        }
        if (filter.from() != null && filter.to() != null && !filter.from().isBefore(filter.to())) {
            throw new BusinessRuleException("INVALID_PERIOD",
                    "The period must start before it ends.");
        }
        List<ExportRow> rows = queries.workOrders(access.scope(unitId), filter, clock.instant(),
                MAX_ROWS + 1);
        if (rows.size() > MAX_ROWS) {
            throw new BusinessRuleException("EXPORT_TOO_LARGE",
                    "More than 10000 work orders match; narrow the filters.");
        }
        return sheet.write(rows, settings.zone());
    }
}
