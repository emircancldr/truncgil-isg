package com.truncgil.isg.user.application;

import com.truncgil.isg.user.domain.MemberRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Request bodies of user administration. */
public final class UserCommands {

    static final String EMPLOYEE_NO_PATTERN = "^[A-Za-z0-9][A-Za-z0-9._-]*$";

    private UserCommands() {
    }

    /**
     * New user. A temporary password is generated and returned once; {@code EMPLOYEE} is always
     * granted besides the given roles.
     */
    public record CreateUser(
            @NotBlank @Size(max = 32) @Pattern(regexp = EMPLOYEE_NO_PATTERN) String employeeNo,
            @NotBlank @Size(max = 200) String fullName,
            @Email @Size(max = 254) String email,
            @Size(max = 32) String phone,
            @Size(max = 120) String jobTitle,
            List<@NotBlank String> roles) {
    }

    public record UpdateUser(
            @NotBlank @Size(max = 200) String fullName,
            @Email @Size(max = 254) String email,
            @Size(max = 32) String phone,
            @Size(max = 120) String jobTitle) {
    }

    /** Replaces the directly granted system roles; {@code EMPLOYEE} is always kept. */
    public record SetRoles(@NotNull List<@NotBlank String> roles) {
    }

    public record SetMembership(@NotNull MemberRole memberRole, @Size(max = 120) String title) {
    }
}
