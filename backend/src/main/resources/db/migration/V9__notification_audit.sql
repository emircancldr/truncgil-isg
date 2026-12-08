-- Notification center, push and e-mail deliveries, audit log and system settings
-- (implementation plan, sections 5.6, 10.6 and 13.2). user_device comes from V4.

-- One row per recipient. Ids are UUIDv7, so ordering by id is ordering by creation time; the
-- notification center pages with the id as cursor.
CREATE TABLE notification
(
    id            uuid PRIMARY KEY      DEFAULT uuidv7(),
    recipient_id  uuid         NOT NULL REFERENCES app_user (id),
    type          varchar(40)  NOT NULL,
    title         varchar(200) NOT NULL,
    body          varchar(1000) NOT NULL,
    report_id     uuid REFERENCES hazard_report (id),
    work_order_id uuid REFERENCES work_order (id),
    read_at       timestamptz,
    created_at    timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX notification_recipient_idx ON notification (recipient_id, id DESC);
CREATE INDEX notification_unread_idx ON notification (recipient_id) WHERE read_at IS NULL;

-- Push (one row per device) and e-mail copies of a notification. A delivery waits as PENDING
-- until next_attempt_at; failed attempts are retried with a growing delay and end as FAILED.
-- SKIPPED means the channel is not configured on this server.
CREATE TABLE notification_delivery
(
    id              uuid PRIMARY KEY     DEFAULT uuidv7(),
    notification_id uuid        NOT NULL REFERENCES notification (id) ON DELETE CASCADE,
    channel         varchar(10) NOT NULL,
    device_id       uuid REFERENCES user_device (id) ON DELETE SET NULL,
    status          varchar(10) NOT NULL DEFAULT 'PENDING',
    attempt_count   smallint    NOT NULL DEFAULT 0,
    last_error      varchar(500),
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    sent_at         timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT notification_delivery_channel_ck CHECK (channel IN ('PUSH', 'EMAIL')),
    CONSTRAINT notification_delivery_status_ck
        CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED')),
    CONSTRAINT notification_delivery_device_ck CHECK (channel = 'PUSH' OR device_id IS NULL)
);

CREATE INDEX notification_delivery_notification_idx ON notification_delivery (notification_id);
CREATE INDEX notification_delivery_due_idx ON notification_delivery (next_attempt_at)
    WHERE status = 'PENDING';

-- Administrative changes, refused access to other people's records and reads of personal data.
-- Not partitioned; searched by time, record and actor.
CREATE TABLE audit_log
(
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id    uuid REFERENCES app_user (id),
    action      varchar(60) NOT NULL,
    entity_type varchar(40) NOT NULL,
    entity_id   varchar(64),
    before_data jsonb,
    after_data  jsonb,
    ip_address  inet,
    user_agent  varchar(300),
    occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_log_occurred_idx ON audit_log (occurred_at);
CREATE INDEX audit_log_entity_idx ON audit_log (entity_type, entity_id);
CREATE INDEX audit_log_actor_idx ON audit_log (actor_id, occurred_at);

-- The audit log is append only. The application user keeps INSERT and SELECT (for the admin
-- screen) and loses UPDATE, DELETE and TRUNCATE. Superusers skip privilege checks, so a trigger
-- refuses changes for every role.
DO
$$
    BEGIN
        EXECUTE format('REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM PUBLIC, %I',
                       current_user);
    END
$$;

CREATE FUNCTION audit_log_append_only() RETURNS trigger
    LANGUAGE plpgsql AS
$$
BEGIN
    RAISE EXCEPTION 'audit_log is append only' USING ERRCODE = 'insufficient_privilege';
END
$$;

CREATE TRIGGER audit_log_no_update_delete
    BEFORE UPDATE OR DELETE
    ON audit_log
    FOR EACH ROW
EXECUTE FUNCTION audit_log_append_only();

CREATE TRIGGER audit_log_no_truncate
    BEFORE TRUNCATE
    ON audit_log
    FOR EACH STATEMENT
EXECUTE FUNCTION audit_log_append_only();

-- Settings the system administrator can change at runtime. Known keys and their rules live in
-- the settings module; R__seed_settings.sql adds missing keys with their defaults.
CREATE TABLE system_setting
(
    key        varchar(100) PRIMARY KEY,
    value      jsonb       NOT NULL,
    updated_by uuid REFERENCES app_user (id),
    updated_at timestamptz NOT NULL DEFAULT now(),
    version    integer     NOT NULL DEFAULT 0
);
