package com.truncgil.isg.shared.infrastructure.security;

/** Custom claims of the access tokens issued by the identity module. */
public final class JwtClaimNames {

    /** System and unit role codes, such as {@code OHS_SPECIALIST}. */
    public static final String ROLES = "roles";

    /** Permission codes, such as {@code report.create}. */
    public static final String PERMISSIONS = "perms";

    /** Present and {@code true} while the user still has to change the initial password. */
    public static final String PASSWORD_CHANGE_REQUIRED = "pwd_change";

    private JwtClaimNames() {
    }
}
