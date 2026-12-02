package com.truncgil.isg.user.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

/** A person who can log in. Users are deactivated, never deleted. */
@Entity
@Table(name = "app_user")
public class AppUser extends BaseEntity {

    @Column(nullable = false, length = 32)
    private String employeeNo;

    @Column(nullable = false, length = 200)
    private String fullName;

    @Column(length = 254)
    private String email;

    @Column(length = 32)
    private String phone;

    @Column(length = 120)
    private String jobTitle;

    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(nullable = false)
    private boolean mustChangePassword;

    @Column(nullable = false)
    private short failedLoginCount;

    private Instant lastLoginAt;

    private Instant kvkkConsentAt;

    protected AppUser() {
    }

    public AppUser(String employeeNo, String fullName, String passwordHash) {
        this.employeeNo = employeeNo;
        this.fullName = fullName;
        this.passwordHash = passwordHash;
    }

    public void updateContact(String email, String phone, String jobTitle) {
        this.email = email;
        this.phone = phone;
        this.jobTitle = jobTitle;
    }

    /** Imported users must pick their own password at first login. */
    public void requirePasswordChange() {
        this.mustChangePassword = true;
    }

    public void giveKvkkConsent(Instant at) {
        this.kvkkConsentAt = at;
    }

    public void deactivate() {
        this.status = UserStatus.INACTIVE;
    }

    public String getEmployeeNo() {
        return employeeNo;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public UserStatus getStatus() {
        return status;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public short getFailedLoginCount() {
        return failedLoginCount;
    }

    public Instant getLastLoginAt() {
        return lastLoginAt;
    }

    public Instant getKvkkConsentAt() {
        return kvkkConsentAt;
    }
}
