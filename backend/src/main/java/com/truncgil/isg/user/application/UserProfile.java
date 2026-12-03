package com.truncgil.isg.user.application;

import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Profile of the signed-in user with effective roles, permissions and unit memberships. */
public record UserProfile(
        UUID id,
        String employeeNo,
        String fullName,
        String email,
        String phone,
        String jobTitle,
        Set<String> roles,
        Set<String> permissions,
        List<Membership> units,
        boolean passwordChangeRequired,
        boolean kvkkConsentRequired) {

    /** Membership in a unit; {@code memberRole} is MANAGER or STAFF. */
    public record Membership(UUID unitId, String memberRole, String title) {
    }
}
