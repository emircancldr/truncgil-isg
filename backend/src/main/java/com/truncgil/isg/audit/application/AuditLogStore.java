package com.truncgil.isg.audit.application;

import java.util.List;

/** Audit log storage; rows are only ever added. Implemented with SQL in infrastructure. */
public interface AuditLogStore {

    void append(AuditEntry entry);

    /** Rows matching the filter below {@code beforeId} (null: from the newest), newest first. */
    List<AuditLogView> search(AuditLogFilter filter, Long beforeId, int limit);
}
