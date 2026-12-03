package com.truncgil.isg.user.domain;

/** Role of a user inside a unit: unit manager or unit staff. */
public enum MemberRole {
    MANAGER("UNIT_MANAGER"),
    STAFF("UNIT_STAFF");

    private final String roleCode;

    MemberRole(String roleCode) {
        this.roleCode = roleCode;
    }

    /** Code of the role whose permissions a member with this unit role receives. */
    public String roleCode() {
        return roleCode;
    }
}
