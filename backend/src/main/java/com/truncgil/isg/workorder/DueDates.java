package com.truncgil.isg.workorder;

import java.time.Instant;
import java.util.UUID;

/** Due dates computed for a new work order and the policy they came from. */
public record DueDates(UUID policyId, Instant responseDueAt, Instant resolutionDueAt) {
}
