package com.truncgil.isg.activity.api;

import com.truncgil.isg.activity.application.ActivityService;
import com.truncgil.isg.activity.application.ActivityViews.CommentView;
import com.truncgil.isg.activity.application.ActivityViews.TimelineEntry;
import com.truncgil.isg.activity.domain.Subject;
import com.truncgil.isg.shared.application.CursorPage;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Timelines and comments of work orders and reports, paged with a cursor: pass the
 * {@code nextCursor} of a page as {@code after} to get the next one.
 */
@RestController
@RequestMapping("/api/v1")
@Tag(name = "Activity", description = "Timelines and comments")
class ActivityController {

    private final ActivityService activity;

    ActivityController(ActivityService activity) {
        this.activity = activity;
    }

    /** A new comment. */
    record NewComment(@NotBlank @Size(max = 2000) String body) {
    }

    @GetMapping("/work-orders/{id}/timeline")
    @Operation(operationId = "getWorkOrderTimeline",
            summary = "Everything that happened to a work order, in order")
    CursorPage<TimelineEntry> workOrderTimeline(@PathVariable UUID id,
            @RequestParam(required = false) String after,
            @RequestParam(defaultValue = "50") int limit) {
        return activity.timeline(Subject.workOrder(id), after, limit);
    }

    @GetMapping("/reports/{id}/timeline")
    @Operation(operationId = "getReportTimeline",
            summary = "Everything that happened to a report, in order")
    CursorPage<TimelineEntry> reportTimeline(@PathVariable UUID id,
            @RequestParam(required = false) String after,
            @RequestParam(defaultValue = "50") int limit) {
        return activity.timeline(Subject.report(id), after, limit);
    }

    @GetMapping("/work-orders/{id}/comments")
    @Operation(operationId = "listWorkOrderComments")
    CursorPage<CommentView> workOrderComments(@PathVariable UUID id,
            @RequestParam(required = false) UUID after,
            @RequestParam(defaultValue = "50") int limit) {
        return activity.comments(Subject.workOrder(id), after, limit);
    }

    @GetMapping("/reports/{id}/comments")
    @Operation(operationId = "listReportComments")
    CursorPage<CommentView> reportComments(@PathVariable UUID id,
            @RequestParam(required = false) UUID after,
            @RequestParam(defaultValue = "50") int limit) {
        return activity.comments(Subject.report(id), after, limit);
    }

    @PostMapping("/work-orders/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(operationId = "commentOnWorkOrder", summary = "Comment on a work order you can see")
    CommentView commentOnWorkOrder(@PathVariable UUID id, @Valid @RequestBody NewComment body) {
        return activity.comment(Subject.workOrder(id), body.body());
    }

    @PostMapping("/reports/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(operationId = "commentOnReport", summary = "Comment on a report you can see")
    CommentView commentOnReport(@PathVariable UUID id, @Valid @RequestBody NewComment body) {
        return activity.comment(Subject.report(id), body.body());
    }
}
