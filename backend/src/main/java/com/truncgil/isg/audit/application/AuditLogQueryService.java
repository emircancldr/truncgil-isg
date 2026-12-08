package com.truncgil.isg.audit.application;

import com.truncgil.isg.shared.application.CursorPage;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Audit log search for administrators with {@code audit.read}, newest first. */
@Service
@Transactional(readOnly = true)
public class AuditLogQueryService {

    static final int MAX_PAGE = 100;

    private final AuditLogStore store;

    AuditLogQueryService(AuditLogStore store) {
        this.store = store;
    }

    /** Pass the {@code nextCursor} of a page as {@code before} to get older entries. */
    public CursorPage<AuditLogView> search(AuditLogFilter filter, Long before, int limit) {
        int size = Math.clamp(limit, 1, MAX_PAGE);
        return CursorPage.of(store.search(filter, before, size + 1), size,
                row -> Long.toString(row.id()));
    }
}
