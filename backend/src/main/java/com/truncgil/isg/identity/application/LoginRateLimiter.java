package com.truncgil.isg.identity.application;

/** Limits login attempts per client address. */
public interface LoginRateLimiter {

    /**
     * Takes one attempt from the client's allowance.
     *
     * @throws com.truncgil.isg.shared.domain.TooManyRequestsException when none is left
     */
    void acquire(String clientAddress);
}
