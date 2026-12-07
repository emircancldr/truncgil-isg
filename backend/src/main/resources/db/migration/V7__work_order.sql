-- Work orders with their state machine data, report links, assignment and hold history, and
-- the SLA policies that set their due dates.

CREATE TABLE sla_policy
(
    id                 uuid PRIMARY KEY      DEFAULT uuidv7(),
    priority           varchar(2)   NOT NULL,
    name               varchar(100) NOT NULL,
    response_minutes   integer      NOT NULL,
    resolution_minutes integer      NOT NULL,
    is_active          boolean      NOT NULL DEFAULT true,
    created_at         timestamptz  NOT NULL DEFAULT now(),
    created_by         uuid,
    updated_at         timestamptz  NOT NULL DEFAULT now(),
    updated_by         uuid,
    version            integer      NOT NULL DEFAULT 0,
    CONSTRAINT sla_policy_priority_uk UNIQUE (priority),
    CONSTRAINT sla_policy_priority_ck CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
    CONSTRAINT sla_policy_minutes_ck
        CHECK (response_minutes > 0 AND resolution_minutes >= response_minutes)
);

-- Starting values from the implementation plan (section 5.5); administrators may change them.
INSERT INTO sla_policy (priority, name, response_minutes, resolution_minutes)
VALUES ('P1', 'Kritik', 60, 480),
       ('P2', 'Yüksek', 240, 2880),
       ('P3', 'Orta', 1440, 10080),
       ('P4', 'Düşük', 4320, 43200);

CREATE TABLE work_order
(
    id                uuid PRIMARY KEY      DEFAULT uuidv7(),
    wo_no             varchar(20)  NOT NULL,
    title             varchar(150) NOT NULL,
    description       text,
    status            varchar(20)  NOT NULL DEFAULT 'OPEN',
    priority          varchar(2)   NOT NULL,
    unit_id           uuid         NOT NULL REFERENCES unit (id),
    assignee_id       uuid REFERENCES app_user (id),
    category_id       uuid REFERENCES category (id),
    location_id       uuid REFERENCES location (id),
    equipment_id      uuid REFERENCES equipment (id),
    sla_policy_id     uuid         NOT NULL REFERENCES sla_policy (id),
    response_due_at   timestamptz  NOT NULL,
    resolution_due_at timestamptz  NOT NULL,
    interim_measure   text,
    resolution_note   text,
    started_at        timestamptz,
    resolved_at       timestamptz,
    closed_at         timestamptz,
    closed_by         uuid REFERENCES app_user (id),
    reopen_count      smallint     NOT NULL DEFAULT 0,
    created_at        timestamptz  NOT NULL DEFAULT now(),
    created_by        uuid REFERENCES app_user (id),
    updated_at        timestamptz  NOT NULL DEFAULT now(),
    updated_by        uuid,
    version           integer      NOT NULL DEFAULT 0,
    CONSTRAINT work_order_no_uk UNIQUE (wo_no),
    CONSTRAINT work_order_status_ck
        CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED',
                          'RETURNED', 'CANCELLED')),
    CONSTRAINT work_order_priority_ck CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
    -- P1: an interim measure must be in place until the repair (section 5.5).
    CONSTRAINT work_order_interim_ck CHECK (priority <> 'P1' OR interim_measure IS NOT NULL),
    CONSTRAINT work_order_assignee_ck
        CHECK (status NOT IN ('ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED')
            OR assignee_id IS NOT NULL),
    CONSTRAINT work_order_resolution_ck
        CHECK (status NOT IN ('RESOLVED', 'CLOSED') OR resolution_note IS NOT NULL),
    CONSTRAINT work_order_closed_ck CHECK (status <> 'CLOSED' OR closed_at IS NOT NULL),
    CONSTRAINT work_order_due_ck CHECK (resolution_due_at >= response_due_at),
    CONSTRAINT work_order_reopen_ck CHECK (reopen_count >= 0)
);

CREATE INDEX work_order_unit_status_idx ON work_order (unit_id, status);
CREATE INDEX work_order_assignee_status_idx ON work_order (assignee_id, status);
-- The SLA job only looks at work that is still open (section 10.8).
CREATE INDEX work_order_response_due_idx ON work_order (response_due_at)
    WHERE status NOT IN ('CLOSED', 'CANCELLED');
CREATE INDEX work_order_resolution_due_idx ON work_order (resolution_due_at)
    WHERE status NOT IN ('CLOSED', 'CANCELLED');
CREATE INDEX work_order_category_idx ON work_order (category_id);
CREATE INDEX work_order_location_idx ON work_order (location_id);
CREATE INDEX work_order_equipment_idx ON work_order (equipment_id);

-- Reports behind a work order: the one it was created from (ORIGIN) and duplicates linked later.
-- A report belongs to at most one work order at a time; a cancelled work order unlinks them.
CREATE TABLE work_order_report
(
    work_order_id uuid        NOT NULL REFERENCES work_order (id),
    report_id     uuid        NOT NULL REFERENCES hazard_report (id),
    link_type     varchar(10) NOT NULL,
    linked_by     uuid REFERENCES app_user (id),
    linked_at     timestamptz NOT NULL,
    unlinked_at   timestamptz,
    PRIMARY KEY (work_order_id, report_id),
    CONSTRAINT work_order_report_type_ck CHECK (link_type IN ('ORIGIN', 'DUPLICATE'))
);

CREATE UNIQUE INDEX work_order_report_active_uk ON work_order_report (report_id)
    WHERE unlinked_at IS NULL;

-- Who held the work and why it ended, for unit and staff performance reports.
CREATE TABLE work_order_assignment
(
    id            uuid PRIMARY KEY     DEFAULT uuidv7(),
    work_order_id uuid        NOT NULL REFERENCES work_order (id),
    unit_id       uuid        NOT NULL REFERENCES unit (id),
    assignee_id   uuid        NOT NULL REFERENCES app_user (id),
    assigned_by   uuid REFERENCES app_user (id),
    assigned_at   timestamptz NOT NULL,
    ended_at      timestamptz,
    end_reason    varchar(500)
);

CREATE INDEX work_order_assignment_order_idx ON work_order_assignment (work_order_id);
CREATE INDEX work_order_assignment_assignee_idx ON work_order_assignment (assignee_id);
CREATE UNIQUE INDEX work_order_assignment_current_uk ON work_order_assignment (work_order_id)
    WHERE ended_at IS NULL;

CREATE TABLE work_order_hold
(
    id            uuid PRIMARY KEY     DEFAULT uuidv7(),
    work_order_id uuid        NOT NULL REFERENCES work_order (id),
    reason        varchar(20) NOT NULL,
    note          text,
    started_at    timestamptz NOT NULL,
    ended_at      timestamptz,
    created_by    uuid REFERENCES app_user (id),
    CONSTRAINT work_order_hold_reason_ck
        CHECK (reason IN ('MATERIAL', 'APPROVAL', 'CONTRACTOR', 'PRODUCTION_STOP', 'OTHER')),
    CONSTRAINT work_order_hold_note_ck CHECK (reason <> 'OTHER' OR note IS NOT NULL)
);

CREATE INDEX work_order_hold_order_idx ON work_order_hold (work_order_id);
CREATE UNIQUE INDEX work_order_hold_open_uk ON work_order_hold (work_order_id)
    WHERE ended_at IS NULL;

-- Repair evidence photos belong to work orders.
ALTER TABLE attachment
    ADD CONSTRAINT attachment_work_order_fk FOREIGN KEY (work_order_id) REFERENCES work_order (id);
