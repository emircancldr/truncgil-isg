package com.truncgil.isg.sla;

import java.time.Instant;
import java.util.UUID;

/**
 * A work order crossed an escalation threshold. Published once per work order and threshold.
 * Level 1 goes to the unit manager, level 2 also to the OHS specialists, level 3 to the
 * executives (see the notification module).
 *
 * @param threshold RESPONSE_WARNING, RESPONSE_BREACH, RESOLUTION_BREACH or RESOLUTION_CRITICAL
 * @param crossedAt when the threshold was reached
 * @param detectedAt when the job noticed it; later than {@code crossedAt} after downtime or
 *     when due dates were moved into the past
 */
public record SlaThresholdReached(UUID workOrderId, String woNo, UUID unitId, String priority,
        String threshold, int level, Instant dueAt, Instant crossedAt, Instant detectedAt) {
}
