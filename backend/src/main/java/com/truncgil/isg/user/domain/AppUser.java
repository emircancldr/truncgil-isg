package com.truncgil.isg.user.domain;

import com.truncgil.isg.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Duration;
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

    private Instant lockedUntil;

    private Instant kvkkConsentAt;

    protected AppUser() {
    }

    public AppUser(String employeeNo, String fullName, String passwordHash) {
        this.employeeNo = employeeNo;
        this.fullName = fullName;
        this.passwordHash = passwordHash;
    }

    public void updateProfile(String fullName, String email, String phone, String jobTitle) {
        this.fullName = fullName;
        updateContact(email, phone, jobTitle);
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

    /** Records when the privacy notice was accepted; the first acceptance is kept. */
    public void giveKvkkConsent(Instant at) {
        if (this.kvkkConsentAt == null) {
            this.kvkkConsentAt = at;
        }
    }

    /** True while a temporary lock from failed logins is in effect. */
    public boolean isLockedAt(Instant now) {
        return lockedUntil != null && lockedUntil.isAfter(now);
    }

    /**
     * Counts a failed login. Reaching {@code maxAttempts} locks the account for
     * {@code lockDuration} and starts the count again.
     *
     * @return true when this attempt locked the account
     */
    public boolean recordFailedLogin(Instant now, int maxAttempts, Duration lockDuration) {
        failedLoginCount++;
        if (failedLoginCount < maxAttempts) {
            return false;
        }
        failedLoginCount = 0;
        lockedUntil = now.plus(lockDuration);
        return true;
    }

    public void recordSuccessfulLogin(Instant now) {
        failedLoginCount = 0;
        lockedUntil = null;
        lastLoginAt = now;
    }

    /** Stores a new password hash; the user is no longer asked to change the password. */
    public void changePasswordHash(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
        this.mustChangePassword = false;
    }

    /**
     * Sets a temporary password chosen by an administrator. The user must replace it at the next
     * login; a lock from failed logins is lifted.
     */
    public void resetPassword(String temporaryPasswordHash) {
        this.passwordHash = temporaryPasswordHash;
        this.mustChangePassword = true;
        this.failedLoginCount = 0;
        this.lockedUntil = null;
    }

    /** Opens a deactivated or locked account again. */
    public void activate() {
        this.status = UserStatus.ACTIVE;
        this.failedLoginCount = 0;
        this.lockedUntil = null;
    }

    public boolean isActive() {
        return status == UserStatus.ACTIVE;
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

    public Instant getLockedUntil() {
        return lockedUntil;
    }

    public Instant getKvkkConsentAt() {
        return kvkkConsentAt;
    }
}
