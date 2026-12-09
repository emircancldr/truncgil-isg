package com.truncgil.isg.analytics.application;

import com.truncgil.isg.analytics.application.ClosureForm.Header;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** Reads the work order, its photos and its timeline for the closure form. */
public interface ClosureFormQueries {

    Optional<Header> header(UUID workOrderId, Instant now);

    /** Photos with a thumbnail: report photos and repair evidence, oldest first. */
    List<PhotoRef> photos(UUID workOrderId);

    /** Timeline entries in the order they happened; at most {@code limit}. */
    List<TimelineRow> timeline(UUID workOrderId, int limit);

    record PhotoRef(UUID attachmentId, boolean evidence, Instant createdAt) {
    }

    record TimelineRow(Instant at, String eventType, String actor, Map<String, String> details) {
    }
}
