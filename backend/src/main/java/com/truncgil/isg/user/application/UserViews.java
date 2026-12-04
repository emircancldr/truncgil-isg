package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.AppUser;
import com.truncgil.isg.user.domain.UserStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Response bodies of user administration. */
public final class UserViews {

    private UserViews() {
    }

    /** A row of the user list. */
    public record UserSummary(UUID id, String employeeNo, String fullName, String email,
            String jobTitle, UserStatus status, boolean mustChangePassword, Instant lastLoginAt) {

        static UserSummary of(AppUser user) {
            return new UserSummary(user.getId(), user.getEmployeeNo(), user.getFullName(),
                    user.getEmail(), user.getJobTitle(), user.getStatus(),
                    user.isMustChangePassword(), user.getLastLoginAt());
        }
    }

    /** One user with directly granted system roles and unit memberships. */
    public record UserDetail(UUID id, String employeeNo, String fullName, String email,
            String phone, String jobTitle, UserStatus status, boolean mustChangePassword,
            Instant lockedUntil, Instant lastLoginAt, List<String> roles,
            List<Membership> units, Integer version) {
    }

    public record Membership(UUID unitId, String unitCode, String unitName, String memberRole,
            String title) {
    }

    /** Returned once after creating a user or resetting a password; it is not stored. */
    public record TemporaryPassword(UserDetail user, String temporaryPassword) {
    }
}
