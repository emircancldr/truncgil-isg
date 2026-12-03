package com.truncgil.isg.user.application;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * First administrator, created only while the user table is empty. Leaving the password blank
 * turns the feature off.
 */
@ConfigurationProperties("isg.bootstrap.admin")
public record BootstrapAdminProperties(String employeeNo, String fullName, String password) {

    boolean enabled() {
        return password != null && !password.isBlank();
    }
}
