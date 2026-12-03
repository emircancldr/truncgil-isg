package com.truncgil.isg.identity.application;

import java.time.Instant;

/** A signed access token and the moment it stops being valid. */
public record IssuedAccessToken(String value, Instant expiresAt) {
}
