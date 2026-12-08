package com.truncgil.isg.user.infrastructure;

import com.truncgil.isg.user.application.DirectoryQueries;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Recipient lookups in plain SQL. A permission comes either from a system role in
 * {@code user_role} or from a unit membership, whose MANAGER and STAFF roles stand for the
 * UNIT_MANAGER and UNIT_STAFF roles (the same rule as the access token).
 */
@Component
class JdbcDirectoryQueries implements DirectoryQueries {

    private final JdbcClient jdbc;

    JdbcDirectoryQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<UUID> activeUsersWithPermission(String permission) {
        return jdbc.sql("""
                        SELECT u.id
                        FROM app_user u
                        WHERE u.status = 'ACTIVE'
                          AND EXISTS (
                            SELECT 1
                            FROM role r
                            JOIN role_permission rp ON rp.role_id = r.id
                            JOIN permission p ON p.id = rp.permission_id
                            WHERE p.code = :permission
                              AND (EXISTS (SELECT 1 FROM user_role ur
                                           WHERE ur.user_id = u.id AND ur.role_id = r.id)
                                   OR EXISTS (SELECT 1 FROM unit_member m
                                              WHERE m.user_id = u.id
                                                AND r.code = CASE m.member_role
                                                                 WHEN 'MANAGER' THEN 'UNIT_MANAGER'
                                                                 ELSE 'UNIT_STAFF' END)))""")
                .param("permission", permission)
                .query(UUID.class)
                .list();
    }

    @Override
    public List<UUID> activeUsersWithRole(String roleCode) {
        return jdbc.sql("""
                        SELECT u.id
                        FROM app_user u
                        JOIN user_role ur ON ur.user_id = u.id
                        JOIN role r ON r.id = ur.role_id
                        WHERE u.status = 'ACTIVE' AND r.code = :roleCode""")
                .param("roleCode", roleCode)
                .query(UUID.class)
                .list();
    }

    @Override
    public List<UUID> activeUnitManagers(UUID unitId) {
        return jdbc.sql("""
                        SELECT u.id
                        FROM app_user u
                        JOIN unit_member m ON m.user_id = u.id
                        WHERE u.status = 'ACTIVE' AND m.unit_id = :unitId
                          AND m.member_role = 'MANAGER'""")
                .param("unitId", unitId)
                .query(UUID.class)
                .list();
    }

    @Override
    public Optional<String> activeUserEmail(UUID userId) {
        return jdbc.sql("""
                        SELECT email FROM app_user
                        WHERE id = :id AND status = 'ACTIVE' AND email IS NOT NULL""")
                .param("id", userId)
                .query(String.class)
                .optional();
    }
}
