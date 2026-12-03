package com.truncgil.isg.identity.application;

import com.truncgil.isg.user.UserAuthorities;
import java.util.UUID;

/** Signs short-lived access tokens. Implemented with RS256 JWTs in the infrastructure layer. */
public interface AccessTokenIssuer {

    IssuedAccessToken issue(UUID userId, UserAuthorities authorities,
            boolean passwordChangeRequired);
}
