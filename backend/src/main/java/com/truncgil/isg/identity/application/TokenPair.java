package com.truncgil.isg.identity.application;

import java.util.UUID;

/**
 * Tokens handed to the client after login, refresh or password change.
 *
 * @param refreshTokenId id of the stored refresh token, never sent to the client
 */
public record TokenPair(
        String accessToken,
        long accessTokenExpiresIn,
        String refreshToken,
        long refreshTokenExpiresIn,
        boolean passwordChangeRequired,
        UUID refreshTokenId) {
}
