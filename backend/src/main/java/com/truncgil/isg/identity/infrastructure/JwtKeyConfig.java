package com.truncgil.isg.identity.infrastructure;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.KeyUse;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import java.io.IOException;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.interfaces.RSAPrivateCrtKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.RSAPublicKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ssl.pem.PemContent;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/**
 * RS256 signing key, JWT encoder and the decoder the resource server uses. The key id is the
 * RFC 7638 thumbprint, so a new key gets a new id in the JWKS.
 */
@Configuration(proxyBeanMethods = false)
class JwtKeyConfig {

    private static final Logger LOG = LoggerFactory.getLogger(JwtKeyConfig.class);
    private static final int MIN_KEY_BITS = 2048;

    @Bean
    RSAKey jwtSigningKey(JwtProperties properties) throws GeneralSecurityException, JOSEException {
        KeyPair keyPair = properties.hasPrivateKey()
                ? load(properties.privateKey())
                : ephemeral(properties);
        RSAPublicKey publicKey = (RSAPublicKey) keyPair.getPublic();
        if (publicKey.getModulus().bitLength() < MIN_KEY_BITS) {
            throw new IllegalStateException("The JWT signing key must have at least "
                    + MIN_KEY_BITS + " bits");
        }
        return new RSAKey.Builder(publicKey)
                .privateKey(keyPair.getPrivate())
                .keyUse(KeyUse.SIGNATURE)
                .algorithm(JWSAlgorithm.RS256)
                .keyIDFromThumbprint()
                .build();
    }

    @Bean
    JwtEncoder jwtEncoder(RSAKey jwtSigningKey) {
        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(jwtSigningKey)));
    }

    @Bean
    JwtDecoder jwtDecoder(RSAKey jwtSigningKey, JwtProperties properties) throws JOSEException {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(jwtSigningKey.toRSAPublicKey())
                .signatureAlgorithm(SignatureAlgorithm.RS256)
                .build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(properties.issuer()));
        return decoder;
    }

    private static KeyPair load(String value) throws GeneralSecurityException {
        PrivateKey privateKey;
        try {
            PemContent pem = PemContent.isPresentInText(value)
                    ? PemContent.of(value)
                    : PemContent.load(Path.of(value.strip()));
            privateKey = pem.getPrivateKey();
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot read the JWT private key file " + value, ex);
        }
        if (!(privateKey instanceof RSAPrivateCrtKey rsa)) {
            throw new IllegalStateException("The JWT signing key must be an RSA private key");
        }
        RSAPublicKeySpec publicSpec =
                new RSAPublicKeySpec(rsa.getModulus(), rsa.getPublicExponent());
        return new KeyPair(KeyFactory.getInstance("RSA").generatePublic(publicSpec), rsa);
    }

    private static KeyPair ephemeral(JwtProperties properties) throws GeneralSecurityException {
        if (!properties.allowEphemeralKey()) {
            throw new IllegalStateException(
                    "No JWT signing key configured. Set ISG_JWT_PRIVATE_KEY to a PEM file path.");
        }
        LOG.warn("No JWT signing key configured; using a temporary key. Tokens stop working "
                + "after a restart. Never use this in production.");
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(MIN_KEY_BITS);
        return generator.generateKeyPair();
    }
}
