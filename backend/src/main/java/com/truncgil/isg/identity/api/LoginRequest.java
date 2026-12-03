package com.truncgil.isg.identity.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Login with employee number or e-mail.
 *
 * @param login employee number, or e-mail when it contains {@code @}
 */
record LoginRequest(
        @NotBlank @Size(max = 254) String login,
        @NotBlank @Size(max = 200) String password) {

    /** Keeps the password out of logs. */
    @Override
    public String toString() {
        return "LoginRequest[login=" + login + ", password=***]";
    }
}
