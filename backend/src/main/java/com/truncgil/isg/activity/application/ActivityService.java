package com.truncgil.isg.activity.application;

import com.truncgil.isg.activity.CommentAdded;
import com.truncgil.isg.activity.CommentThreads;
import com.truncgil.isg.activity.application.ActivityViews.CommentView;
import com.truncgil.isg.activity.application.ActivityViews.TimelineEntry;
import com.truncgil.isg.activity.domain.Subject;
import com.truncgil.isg.activity.domain.TimelineCursor;
import com.truncgil.isg.report.ReportVisibility;
import com.truncgil.isg.shared.application.CursorPage;
import com.truncgil.isg.shared.application.CurrentUser;
import com.truncgil.isg.shared.application.CurrentUserProvider;
import com.truncgil.isg.workorder.WorkOrderVisibility;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Timelines and comments of reports and work orders. Whoever may see the record may read its
 * timeline and comment on it; anyone else gets 404, as for the record itself.
 */
@Service
@Transactional
public class ActivityService implements CommentThreads {

    public static final int MAX_PAGE = 100;

    private final ActivityStore store;
    private final ReportVisibility reports;
    private final WorkOrderVisibility workOrders;
    private final CurrentUserProvider currentUser;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    ActivityService(ActivityStore store, ReportVisibility reports, WorkOrderVisibility workOrders,
            CurrentUserProvider currentUser, ApplicationEventPublisher events, Clock clock) {
        this.store = store;
        this.reports = reports;
        this.workOrders = workOrders;
        this.currentUser = currentUser;
        this.events = events;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public CursorPage<TimelineEntry> timeline(Subject subject, String after, int limit) {
        requireVisible(subject);
        int size = Math.clamp(limit, 1, MAX_PAGE);
        return CursorPage.of(store.timeline(subject, TimelineCursor.parse(after), size + 1), size,
                e -> new TimelineCursor(e.occurredAt(), e.id()).toString());
    }

    @Transactional(readOnly = true)
    public CursorPage<CommentView> comments(Subject subject, UUID after, int limit) {
        requireVisible(subject);
        int size = Math.clamp(limit, 1, MAX_PAGE);
        return CursorPage.of(store.comments(subject, after, size + 1), size,
                c -> c.id().toString());
    }

    /** Adds a comment and a timeline entry pointing to it. */
    public CommentView comment(Subject subject, String body) {
        CurrentUser user = requireVisible(subject);
        Instant now = clock.instant();
        CommentView comment = store.addComment(subject, user.id(), body.strip(), now);
        store.append(subject, user.id(), "COMMENT", null, null,
                Map.of("commentId", comment.id().toString()), now);
        boolean report = subject.type() == Subject.Type.REPORT;
        events.publishEvent(new CommentAdded(comment.id(), report ? subject.id() : null,
                report ? null : subject.id(), user.id()));
        return comment;
    }

    @Override
    @Transactional(readOnly = true)
    public Set<UUID> commenterIds(UUID reportId, UUID workOrderId) {
        return store.commenterIds(reportId != null
                ? Subject.report(reportId)
                : Subject.workOrder(workOrderId));
    }

    private CurrentUser requireVisible(Subject subject) {
        CurrentUser user = currentUser.require();
        if (subject.type() == Subject.Type.REPORT) {
            reports.requireVisible(subject.id(), user);
        } else {
            workOrders.requireVisible(subject.id(), user);
        }
        return user;
    }
}
