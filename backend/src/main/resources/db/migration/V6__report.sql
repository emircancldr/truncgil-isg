-- Hazard reports, their attachments and the yearly counters behind display numbers.

-- One row per document kind and year (BLD-2026-000123). Incremented with
-- INSERT ... ON CONFLICT DO UPDATE, so numbers are unique and have no gaps.
CREATE TABLE document_counter
(
    kind       varchar(10) NOT NULL,
    year       smallint    NOT NULL,
    last_value integer     NOT NULL,
    PRIMARY KEY (kind, year)
);

CREATE TABLE hazard_report
(
    id                uuid PRIMARY KEY               DEFAULT uuidv7(),
    report_no         varchar(20)           NOT NULL,
    type              varchar(30)           NOT NULL,
    status            varchar(20)           NOT NULL DEFAULT 'SUBMITTED',
    description       text                  NOT NULL,
    -- Turkish stemming: "kablolar" finds "kablo".
    search_vector     tsvector GENERATED ALWAYS AS (to_tsvector('turkish', description)) STORED,
    category_id       uuid REFERENCES category (id),
    equipment_id      uuid REFERENCES equipment (id),
    site_id           uuid                  NOT NULL REFERENCES site (id),
    location_id       uuid REFERENCES location (id),
    position          geometry(Point, 4326) NOT NULL,
    location_note     varchar(200),
    reporter_id       uuid                  NOT NULL REFERENCES app_user (id),
    source            varchar(10)           NOT NULL,
    client_request_id uuid                  NOT NULL,
    reviewed_by       uuid REFERENCES app_user (id),
    reviewed_at       timestamptz,
    rejection_reason  text,
    created_at        timestamptz           NOT NULL DEFAULT now(),
    created_by        uuid,
    updated_at        timestamptz           NOT NULL DEFAULT now(),
    updated_by        uuid,
    version           integer               NOT NULL DEFAULT 0,
    CONSTRAINT hazard_report_no_uk UNIQUE (report_no),
    CONSTRAINT hazard_report_client_request_uk UNIQUE (client_request_id),
    CONSTRAINT hazard_report_type_ck
        CHECK (type IN ('UNSAFE_CONDITION', 'UNSAFE_ACT', 'NEAR_MISS', 'FAULT')),
    CONSTRAINT hazard_report_status_ck
        CHECK (status IN ('SUBMITTED', 'UNDER_REVIEW', 'CONVERTED', 'DUPLICATE', 'REJECTED',
                          'CLOSED')),
    CONSTRAINT hazard_report_source_ck CHECK (source IN ('WEB', 'IOS', 'ANDROID')),
    CONSTRAINT hazard_report_description_ck
        CHECK (char_length(description) BETWEEN 1 AND 2000),
    CONSTRAINT hazard_report_rejection_ck
        CHECK (status <> 'REJECTED' OR rejection_reason IS NOT NULL)
);

CREATE INDEX hazard_report_status_created_idx ON hazard_report (status, created_at);
CREATE INDEX hazard_report_reporter_created_idx ON hazard_report (reporter_id, created_at);
CREATE INDEX hazard_report_position_gist ON hazard_report USING gist (position);
CREATE INDEX hazard_report_search_gin ON hazard_report USING gin (search_vector);
CREATE INDEX hazard_report_site_idx ON hazard_report (site_id);
CREATE INDEX hazard_report_location_idx ON hazard_report (location_id);
CREATE INDEX hazard_report_category_idx ON hazard_report (category_id);
CREATE INDEX hazard_report_equipment_idx ON hazard_report (equipment_id);

-- A file uploaded straight to object storage. PENDING until the upload is checked, READY after,
-- LINKED once it belongs to a report or (from day 7) a work order. Unlinked files older than
-- 24 hours are deleted by a scheduled job. work_order_id gets its foreign key with the work
-- order table.
CREATE TABLE attachment
(
    id            uuid PRIMARY KEY      DEFAULT uuidv7(),
    report_id     uuid REFERENCES hazard_report (id),
    work_order_id uuid,
    purpose       varchar(16)  NOT NULL,
    status        varchar(16)  NOT NULL DEFAULT 'PENDING',
    storage_key   varchar(200) NOT NULL,
    thumbnail_key varchar(200),
    mime_type     varchar(100) NOT NULL,
    size_bytes    bigint       NOT NULL,
    duration_sec  smallint,
    sha256        varchar(64),
    uploaded_by   uuid         NOT NULL REFERENCES app_user (id),
    created_at    timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT attachment_storage_key_uk UNIQUE (storage_key),
    CONSTRAINT attachment_purpose_ck CHECK (purpose IN ('REPORT', 'EVIDENCE')),
    CONSTRAINT attachment_status_ck CHECK (status IN ('PENDING', 'READY', 'LINKED')),
    CONSTRAINT attachment_owner_ck CHECK (report_id IS NULL OR work_order_id IS NULL),
    CONSTRAINT attachment_linked_ck
        CHECK ((status = 'LINKED') = (report_id IS NOT NULL OR work_order_id IS NOT NULL)),
    CONSTRAINT attachment_ready_ck CHECK (status = 'PENDING' OR sha256 IS NOT NULL),
    CONSTRAINT attachment_size_ck CHECK (size_bytes > 0),
    CONSTRAINT attachment_sha256_ck CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$')
);

CREATE INDEX attachment_report_idx ON attachment (report_id);
CREATE INDEX attachment_work_order_idx ON attachment (work_order_id);
CREATE INDEX attachment_uploader_idx ON attachment (uploaded_by);
-- Finds files that were never linked, for the cleanup job.
CREATE INDEX attachment_unlinked_created_idx ON attachment (created_at) WHERE status <> 'LINKED';
