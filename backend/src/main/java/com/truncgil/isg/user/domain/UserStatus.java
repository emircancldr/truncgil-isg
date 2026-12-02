package com.truncgil.isg.user.domain;

/** Account status. Inactive users keep their records but cannot log in. */
public enum UserStatus {
    ACTIVE,
    LOCKED,
    INACTIVE
}
