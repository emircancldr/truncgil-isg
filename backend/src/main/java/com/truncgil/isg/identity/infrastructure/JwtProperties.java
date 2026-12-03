package com.truncgil.isg.identity.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Access token signing.
 *
 * @param privateKey RSA private key (at least 2048 bits) as PEM text or as a path to a PEM file;
 *     the public key and the JWKS are derived from it
 * @param allowEphemeralKey generate a throwaway key at startup when none is configured; only for
 *     local runs and tests, because every restart invalidates the issued tokens
 */
@ConfigurationProperties("isg.security.jwt")
record JwtProperties(
        @DefaultValue("truncgil-isg") String issuer,
        String privateKey,
        @DefaultValue("false") boolean allowEphemeralKey) {

    boolean hasPrivateKey() {
        return privateKey != null && !privateKey.isBlank();
    }
}
