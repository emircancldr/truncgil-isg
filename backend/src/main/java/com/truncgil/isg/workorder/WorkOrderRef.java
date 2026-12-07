package com.truncgil.isg.workorder;

import java.util.UUID;

/** A work order as the report module sees it. */
public record WorkOrderRef(UUID id, String woNo, String status) {
}
