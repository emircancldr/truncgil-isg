package com.truncgil.isg.identity.application;

import com.truncgil.isg.user.LoginAccount;
import com.truncgil.isg.user.UserAccounts;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Login with employee number or e-mail. Not transactional on purpose: a failed attempt must be
 * counted even though the request ends with an error.
 */
@Service
public class LoginService {

    private final UserAccounts accounts;
    private final CredentialVerifier credentials;
    private final PasswordEncoder passwordEncoder;
    private final LoginRateLimiter rateLimiter;
    private final TokenService tokens;
    /** Compared against when the login is unknown, so the response time does not reveal it. */
    private final String dummyHash;

    LoginService(UserAccounts accounts, CredentialVerifier credentials,
            PasswordEncoder passwordEncoder, LoginRateLimiter rateLimiter, TokenService tokens) {
        this.accounts = accounts;
        this.credentials = credentials;
        this.passwordEncoder = passwordEncoder;
        this.rateLimiter = rateLimiter;
        this.tokens = tokens;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public TokenPair login(String login, String password, String clientAddress) {
        rateLimiter.acquire(clientAddress);
        Optional<LoginAccount> found = accounts.findByLogin(login);
        if (found.isEmpty()) {
            passwordEncoder.matches(password, dummyHash);
            throw AuthErrors.invalidCredentials();
        }
        LoginAccount account = found.get();
        switch (credentials.verify(account, password)) {
            case LOCKED -> throw AuthErrors.accountLocked();
            case INVALID -> throw AuthErrors.invalidCredentials();
            case VALID -> { }
        }
        if (!account.active()) {
            throw AuthErrors.accountDisabled();
        }
        accounts.recordSuccessfulLogin(account.id());
        return tokens.issue(account.id(), UUID.randomUUID(), account.passwordChangeRequired());
    }
}
