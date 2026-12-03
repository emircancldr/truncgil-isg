package com.truncgil.isg.identity.api;

import com.truncgil.isg.identity.application.TokenPair;

/**
 * Tokens in the OAuth 2.0 response style. Lifetimes are in seconds.
 *
 * @param passwordChangeRequired true until the initial password is changed; until then the
 *     access token only reaches the profile and password change endpoints
 */
record TokenResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        String refreshToken,
        long refreshExpiresIn,
        boolean passwordChangeRequired) {

    static TokenResponse from(TokenPair pair) {
        return new TokenResponse(pair.accessToken(), "Bearer", pair.accessTokenExpiresIn(),
                pair.refreshToken(), pair.refreshTokenExpiresIn(), pair.passwordChangeRequired());
    }
}
