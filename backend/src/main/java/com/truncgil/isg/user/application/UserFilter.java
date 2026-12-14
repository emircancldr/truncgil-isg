package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.UserStatus;
import java.util.UUID;

/**
 * Filters of the user list and of bulk assignment; null fields do not filter.
 *
 * @param q text matched against name, employee number and e-mail
 * @param roleCode role the user holds, directly ({@code OHS_SPECIALIST}) or as a member of a
 *                 unit ({@code UNIT_MANAGER})
 */
public record UserFilter(String q, UserStatus status, UUID unitId, String roleCode) {
}
