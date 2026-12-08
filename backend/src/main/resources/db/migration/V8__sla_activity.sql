-- SLA threshold events, comments and the timeline of reports and work orders.

-- One row per threshold a work order crossed. The unique key stops the minute job from
-- recording (and announcing) the same threshold twice.
CREATE TABLE sla_event
(
    id            uuid PRIMARY KEY     DEFAULT uuidv7(),
    work_order_id uuid        NOT NULL REFERENCES work_order (id),
    type          varchar(30) NOT NULL,
    level         smallint    NOT NULL,
    due_at        timestamptz NOT NULL,
    occurred_at   timestamptz NOT NULL,
    CONSTRAINT sla_event_uk UNIQUE (work_order_id, type),
    CONSTRAINT sla_event_type_ck
        CHECK (type IN ('RESPONSE_WARNING', 'RESPONSE_BREACH', 'RESOLUTION_BREACH',
                        'RESOLUTION_CRITICAL')),
    CONSTRAINT sla_event_level_ck CHECK (level BETWEEN 1 AND 3)
);

CREATE INDEX sla_event_occurred_idx ON sla_event (occurred_at);

-- Comments belong to exactly one report or work order (implementation plan, section 10.1).
CREATE TABLE comment
(
    id            uuid PRIMARY KEY     DEFAULT uuidv7(),
    report_id     uuid REFERENCES hazard_report (id),
    work_order_id uuid REFERENCES work_order (id),
    author_id     uuid        NOT NULL REFERENCES app_user (id),
    body          text        NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    edited_at     timestamptz,
    deleted_at    timestamptz,
    CONSTRAINT comment_owner_ck CHECK ((report_id IS NULL) <> (work_order_id IS NULL)),
    CONSTRAINT comment_body_ck CHECK (char_length(body) BETWEEN 1 AND 2000)
);

CREATE INDEX comment_report_idx ON comment (report_id, id);
CREATE INDEX comment_work_order_idx ON comment (work_order_id, id);

-- Every state change, assignment, hold, due date change, SLA threshold and comment. Rows are
-- never changed or deleted. Entries are written in the background, so they are ordered by the
-- moment they happened (occurred_at, then id), which is also the cursor of the timeline pages.
CREATE TABLE timeline_event
(
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    report_id     uuid REFERENCES hazard_report (id),
    work_order_id uuid REFERENCES work_order (id),
    actor_id      uuid REFERENCES app_user (id),
    event_type    varchar(40) NOT NULL,
    from_status   varchar(20),
    to_status     varchar(20),
    payload       jsonb       NOT NULL DEFAULT '{}'::jsonb,
    occurred_at   timestamptz NOT NULL,
    CONSTRAINT timeline_event_owner_ck CHECK ((report_id IS NULL) <> (work_order_id IS NULL))
);

CREATE INDEX timeline_event_report_idx ON timeline_event (report_id, occurred_at, id);
CREATE INDEX timeline_event_work_order_idx ON timeline_event (work_order_id, occurred_at, id);
