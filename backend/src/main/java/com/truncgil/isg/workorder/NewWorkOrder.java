package com.truncgil.isg.workorder;

import com.truncgil.isg.shared.domain.Priority;
import java.util.UUID;

/**
 * A work order opened from a report during triage. Location, equipment and category default to
 * the report's when the specialist does not change them.
 */
public record NewWorkOrder(UUID reportId, String title, String description, UUID unitId,
        Priority priority, String interimMeasure, UUID categoryId, UUID locationId,
        UUID equipmentId) {
}
