-- Users, system roles, permissions and unit memberships.
-- System roles are granted through user_role; unit roles (manager, staff) come from unit_member.

CREATE TABLE app_user
(
    id                   uuid PRIMARY KEY      DEFAULT uuidv7(),
    employee_no          varchar(32)  NOT NULL,
    full_name            varchar(200) NOT NULL,
    email                varchar(254),
    phone                varchar(32),
    job_title            varchar(120),
    password_hash        varchar(100) NOT NULL,
    status               varchar(16)  NOT NULL DEFAULT 'ACTIVE',
    must_change_password boolean      NOT NULL DEFAULT false,
    failed_login_count   smallint     NOT NULL DEFAULT 0,
    last_login_at        timestamptz,
    kvkk_consent_at      timestamptz,
    created_at           timestamptz  NOT NULL DEFAULT now(),
    created_by           uuid,
    updated_at           timestamptz  NOT NULL DEFAULT now(),
    updated_by           uuid,
    version              integer      NOT NULL DEFAULT 0,
    CONSTRAINT app_user_employee_no_uk UNIQUE (employee_no),
    CONSTRAINT app_user_status_ck CHECK (status IN ('ACTIVE', 'LOCKED', 'INACTIVE')),
    CONSTRAINT app_user_failed_login_ck CHECK (failed_login_count >= 0)
);

-- E-mail is optional but unique regardless of letter case.
CREATE UNIQUE INDEX app_user_email_uk ON app_user (lower(email));

CREATE TABLE role
(
    id         uuid PRIMARY KEY      DEFAULT uuidv7(),
    code       varchar(50)  NOT NULL,
    name       varchar(100) NOT NULL,
    is_system  boolean      NOT NULL DEFAULT false,
    created_at timestamptz  NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz  NOT NULL DEFAULT now(),
    updated_by uuid,
    version    integer      NOT NULL DEFAULT 0,
    CONSTRAINT role_code_uk UNIQUE (code)
);

CREATE TABLE permission
(
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    code        varchar(100) NOT NULL,
    description varchar(255),
    CONSTRAINT permission_code_uk UNIQUE (code)
);

CREATE TABLE role_permission
(
    role_id       uuid NOT NULL REFERENCES role (id) ON DELETE CASCADE,
    permission_id uuid NOT NULL REFERENCES permission (id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX role_permission_permission_idx ON role_permission (permission_id);

CREATE TABLE user_role
(
    user_id    uuid        NOT NULL REFERENCES app_user (id),
    role_id    uuid        NOT NULL REFERENCES role (id),
    granted_by uuid REFERENCES app_user (id),
    granted_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX user_role_role_idx ON user_role (role_id);

CREATE TABLE unit_member
(
    unit_id     uuid        NOT NULL REFERENCES unit (id),
    user_id     uuid        NOT NULL REFERENCES app_user (id),
    member_role varchar(16) NOT NULL,
    title       varchar(120),
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (unit_id, user_id),
    CONSTRAINT unit_member_role_ck CHECK (member_role IN ('MANAGER', 'STAFF'))
);

CREATE INDEX unit_member_user_idx ON unit_member (user_id);
