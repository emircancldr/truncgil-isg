-- The customer's own logo (implementation plan, FR-YNT-05). One installation serves one company,
-- so the table holds at most one row; the image is a small PNG and is backed up with the rest.
CREATE TABLE company_logo
(
    only_row   boolean PRIMARY KEY DEFAULT true CHECK (only_row),
    png        bytea       NOT NULL,
    updated_by uuid REFERENCES app_user (id),
    updated_at timestamptz NOT NULL
);
