package com.truncgil.isg.shared.application;

/**
 * Writes the audit log (implementation plan, sections 13.2 and 13.4). Any module records its
 * administrative changes here; the audit module implements it, so modules do not depend on it.
 * The actor, IP address and user agent are taken from the current request.
 */
public interface AuditTrail {

    /**
     * Records a change inside the caller's transaction: the entry is kept only if the change
     * commits. Snapshots are stored as JSON and must not hold secrets such as password hashes.
     *
     * @param before the record before the change, or null when it was created
     * @param after the record after the change
     */
    void changed(String action, String entityType, Object entityId, Object before, Object after);

    /**
     * Records that the current user asked for a record outside their scope. Written in its own
     * transaction, so it stays although the request fails with 404.
     */
    void accessDenied(String entityType, Object entityId);

    /** Records a read of someone's personal data, in its own transaction. */
    void viewed(String entityType, Object entityId);
}
