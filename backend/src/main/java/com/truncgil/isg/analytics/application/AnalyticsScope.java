package com.truncgil.isg.analytics.application;

import java.util.Set;
import java.util.UUID;

/**
 * Whose work the caller may analyse: every work order ({@code all}) or only those of the units
 * they manage (permission {@code analytics.read.all} or {@code analytics.read.unit}).
 *
 * @param unitId optional filter for one unit; outside the caller's units it matches nothing
 */
public record AnalyticsScope(boolean all, Set<UUID> unitIds, UUID unitId) {

    /** Matches no unit; keeps the SQL array non-empty for managers without units. */
    private static final UUID NO_UNIT = new UUID(0, 0);

    public AnalyticsScope {
        unitIds = Set.copyOf(unitIds);
    }

    /** Units for {@code unit_id = ANY(:units)}; never empty. */
    public UUID[] unitArray() {
        return unitIds.isEmpty() ? new UUID[] {NO_UNIT} : unitIds.toArray(UUID[]::new);
    }
}
