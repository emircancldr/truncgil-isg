package com.truncgil.isg.activity;

import java.util.UUID;

/**
 * Someone commented on a report or work order; the notification module tells the people
 * involved. Exactly one of {@code reportId} and {@code workOrderId} is set.
 */
public record CommentAdded(UUID commentId, UUID reportId, UUID workOrderId, UUID authorId) {
}
