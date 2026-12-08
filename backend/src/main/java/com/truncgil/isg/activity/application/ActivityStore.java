package com.truncgil.isg.activity.application;

import com.truncgil.isg.activity.application.ActivityViews.CommentView;
import com.truncgil.isg.activity.application.ActivityViews.TimelineEntry;
import com.truncgil.isg.activity.domain.Subject;
import com.truncgil.isg.activity.domain.TimelineCursor;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Timeline and comment storage. Implemented with SQL in the infrastructure layer. */
public interface ActivityStore {

    void append(Subject subject, UUID actorId, String eventType, String fromStatus,
            String toStatus, Map<String, String> details, Instant occurredAt);

    /** Entries after the cursor in the order they happened; at most {@code limit} rows. */
    List<TimelineEntry> timeline(Subject subject, TimelineCursor after, int limit);

    CommentView addComment(Subject subject, UUID authorId, String body, Instant createdAt);

    /** Comments after the given one (null: from the start), oldest first. */
    List<CommentView> comments(Subject subject, UUID after, int limit);

    /** Authors of the comments that were not deleted. */
    Set<UUID> commenterIds(Subject subject);
}
