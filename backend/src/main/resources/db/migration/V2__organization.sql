-- Organization master data: sites, location tree, units, categories, equipment.
-- Master data is never deleted; it is deactivated with is_active = false.

CREATE TABLE site
(
    id         uuid PRIMARY KEY      DEFAULT uuidv7(),
    code       varchar(32)  NOT NULL,
    name       varchar(200) NOT NULL,
    address    text,
    boundary   geometry(MultiPolygon, 4326),
    is_active  boolean      NOT NULL DEFAULT true,
    created_at timestamptz  NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz  NOT NULL DEFAULT now(),
    updated_by uuid,
    version    integer      NOT NULL DEFAULT 0,
    CONSTRAINT site_code_uk UNIQUE (code)
);

CREATE INDEX site_boundary_gist ON site USING gist (boundary);

CREATE TABLE location
(
    id         uuid PRIMARY KEY      DEFAULT uuidv7(),
    site_id    uuid         NOT NULL REFERENCES site (id),
    parent_id  uuid REFERENCES location (id),
    path       ltree        NOT NULL,
    code       varchar(32)  NOT NULL,
    qr_code    varchar(64),
    name       varchar(200) NOT NULL,
    type       varchar(16)  NOT NULL,
    area       geometry(Polygon, 4326),
    is_active  boolean      NOT NULL DEFAULT true,
    created_at timestamptz  NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz  NOT NULL DEFAULT now(),
    updated_by uuid,
    version    integer      NOT NULL DEFAULT 0,
    CONSTRAINT location_path_uk UNIQUE (path),
    CONSTRAINT location_site_code_uk UNIQUE (site_id, code),
    CONSTRAINT location_qr_code_uk UNIQUE (qr_code),
    CONSTRAINT location_type_ck CHECK (type IN ('BUILDING', 'FLOOR', 'ZONE', 'ROOM', 'LINE', 'OUTDOOR'))
);

CREATE INDEX location_path_gist ON location USING gist (path);
CREATE INDEX location_area_gist ON location USING gist (area);
CREATE INDEX location_parent_idx ON location (parent_id);

CREATE TABLE unit
(
    id         uuid PRIMARY KEY      DEFAULT uuidv7(),
    parent_id  uuid REFERENCES unit (id),
    code       varchar(32)  NOT NULL,
    name       varchar(200) NOT NULL,
    type       varchar(16)  NOT NULL,
    is_active  boolean      NOT NULL DEFAULT true,
    created_at timestamptz  NOT NULL DEFAULT now(),
    created_by uuid,
    updated_at timestamptz  NOT NULL DEFAULT now(),
    updated_by uuid,
    version    integer      NOT NULL DEFAULT 0,
    CONSTRAINT unit_code_uk UNIQUE (code),
    CONSTRAINT unit_type_ck CHECK (type IN ('DEPARTMENT', 'UNIT', 'TEAM'))
);

CREATE INDEX unit_parent_idx ON unit (parent_id);

CREATE TABLE category
(
    id               uuid PRIMARY KEY      DEFAULT uuidv7(),
    parent_id        uuid REFERENCES category (id),
    code             varchar(32)  NOT NULL,
    name             varchar(200) NOT NULL,
    default_unit_id  uuid REFERENCES unit (id),
    default_priority varchar(2),
    is_active        boolean      NOT NULL DEFAULT true,
    created_at       timestamptz  NOT NULL DEFAULT now(),
    created_by       uuid,
    updated_at       timestamptz  NOT NULL DEFAULT now(),
    updated_by       uuid,
    version          integer      NOT NULL DEFAULT 0,
    CONSTRAINT category_code_uk UNIQUE (code),
    CONSTRAINT category_priority_ck CHECK (default_priority IN ('P1', 'P2', 'P3', 'P4'))
);

CREATE INDEX category_parent_idx ON category (parent_id);
CREATE INDEX category_default_unit_idx ON category (default_unit_id);

CREATE TABLE equipment
(
    id          uuid PRIMARY KEY      DEFAULT uuidv7(),
    location_id uuid         NOT NULL REFERENCES location (id),
    unit_id     uuid REFERENCES unit (id),
    code        varchar(32)  NOT NULL,
    qr_code     varchar(64),
    name        varchar(200) NOT NULL,
    type        varchar(64),
    criticality varchar(16)  NOT NULL DEFAULT 'MEDIUM',
    is_active   boolean      NOT NULL DEFAULT true,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_at  timestamptz  NOT NULL DEFAULT now(),
    updated_by  uuid,
    version     integer      NOT NULL DEFAULT 0,
    CONSTRAINT equipment_code_uk UNIQUE (code),
    CONSTRAINT equipment_qr_code_uk UNIQUE (qr_code),
    CONSTRAINT equipment_criticality_ck CHECK (criticality IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

CREATE INDEX equipment_location_idx ON equipment (location_id);
CREATE INDEX equipment_unit_idx ON equipment (unit_id);
