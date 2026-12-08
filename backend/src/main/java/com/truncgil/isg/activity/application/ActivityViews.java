package com.truncgil.isg.activity.application;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Response bodies of timelines and comments. */
public final class ActivityViews {

    private ActivityViews() {
    }

    /**
     * One entry of a timeline.
     *
     * @param eventType for example WORK_ORDER_ASSIGN, REPORT_CONVERT, SLA_RESPONSE_BREACH or
     *     COMMENT
     * @param actorId null for entries caused by the system, such as SLA thresholds
     */
    public record TimelineEntry(long id, String eventType, String fromStatus, String toStatus,
            UUID actorId, String actorName, Map<String, String> details, Instant occurredAt) {
    }

    public record CommentView(UUID id, UUID authorId, String authorName, String body,
            Instant createdAt) {
    }
}
