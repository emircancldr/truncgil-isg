package com.truncgil.isg.user.application;

import com.truncgil.isg.user.application.UserViews.Membership;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Profile of the signed-in user with effective roles, permissions and unit memberships. A
 * membership names its unit, so screens can show it without the unit catalogue.
 */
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
}
