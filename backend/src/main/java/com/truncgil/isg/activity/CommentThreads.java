package com.truncgil.isg.activity;

import java.util.Set;
import java.util.UUID;

/** Who took part in the comments of a report or work order. */
public interface CommentThreads {

    /** Authors of the comments on the report or work order; exactly one id is set. */
    Set<UUID> commenterIds(UUID reportId, UUID workOrderId);
}
