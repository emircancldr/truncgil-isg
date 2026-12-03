-- Sessions: rotating refresh tokens grouped in families, user devices, temporary account lock.

-- Set after too many failed logins; the account opens again on its own when the time passes.
ALTER TABLE app_user
    ADD COLUMN locked_until timestamptz;

CREATE TABLE user_device
(
    id           uuid PRIMARY KEY     DEFAULT uuidv7(),
    user_id      uuid        NOT NULL REFERENCES app_user (id),
    platform     varchar(16) NOT NULL,
    push_token   varchar(512),
    app_version  varchar(32),
    last_seen_at timestamptz,
    created_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT user_device_platform_ck CHECK (platform IN ('IOS', 'ANDROID', 'WEB')),
    CONSTRAINT user_device_push_token_uk UNIQUE (push_token)
);

CREATE INDEX user_device_user_idx ON user_device (user_id);

-- Only the SHA-256 hash of a refresh token is stored. Every refresh revokes the presented token
-- and issues a new one in the same family; a revoked token coming back revokes the whole family.
CREATE TABLE refresh_token
(
    id          uuid PRIMARY KEY     DEFAULT uuidv7(),
    user_id     uuid        NOT NULL REFERENCES app_user (id),
    family_id   uuid        NOT NULL,
    token_hash  varchar(64) NOT NULL,
    device_id   uuid REFERENCES user_device (id) ON DELETE SET NULL,
    expires_at  timestamptz NOT NULL,
    revoked_at  timestamptz,
    replaced_by uuid,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT refresh_token_hash_uk UNIQUE (token_hash),
    CONSTRAINT refresh_token_hash_ck CHECK (token_hash ~ '^[0-9a-f]{64}$')
);

CREATE INDEX refresh_token_family_idx ON refresh_token (family_id);
CREATE INDEX refresh_token_user_idx ON refresh_token (user_id);
CREATE INDEX refresh_token_expires_idx ON refresh_token (expires_at);
