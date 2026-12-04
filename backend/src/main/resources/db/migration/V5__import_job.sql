-- Bulk employee imports from Excel or CSV. Rows with errors are skipped and listed in the error
-- report (CSV text). Files are processed while the request waits, so a job is stored completed.

CREATE TABLE import_job
(
    id           uuid PRIMARY KEY      DEFAULT uuidv7(),
    type         varchar(32)  NOT NULL,
    status       varchar(16)  NOT NULL,
    file_name    varchar(255) NOT NULL,
    total_rows   integer      NOT NULL DEFAULT 0,
    success_rows integer      NOT NULL DEFAULT 0,
    error_rows   integer      NOT NULL DEFAULT 0,
    error_report text,
    created_by   uuid REFERENCES app_user (id),
    created_at   timestamptz  NOT NULL DEFAULT now(),
    completed_at timestamptz,
    CONSTRAINT import_job_type_ck CHECK (type IN ('USERS')),
    CONSTRAINT import_job_status_ck CHECK (status IN ('COMPLETED', 'FAILED')),
    CONSTRAINT import_job_rows_ck CHECK (total_rows = success_rows + error_rows)
);

CREATE INDEX import_job_created_idx ON import_job (created_at DESC);
