-- Grows the demo plant to the size of NFR-02: :users users and :reports reports spread over the
-- last year, with work orders, files, comments, timelines, SLA events and notifications as the
-- API would have written them. Runs in one transaction (load.sh) and always draws the same data;
-- only the dates move with the day it runs. The files exist as rows only, not in object storage.

SELECT setseed(0.42) \g /dev/null

-- UUIDv7 with the time of the record, as the API makes them, but repeatable.
CREATE FUNCTION pg_temp.load_id(at timestamptz, key text) RETURNS uuid
    LANGUAGE sql IMMUTABLE AS
$$
SELECT CAST(lpad(to_hex(CAST(floor(extract(EPOCH FROM at) * 1000) AS bigint)), 12, '0') || '7'
                || substr(md5(key), 1, 3) || '8' || substr(md5(key), 4, 15) AS uuid)
$$;

CREATE FUNCTION pg_temp.minutes(n double precision) RETURNS interval
    LANGUAGE sql IMMUTABLE AS
$$
SELECT make_interval(secs => n * 60)
$$;

-- People: 10 staff and one more manager per unit, 2 more specialists, 3 executives, employees --

CREATE TEMPORARY TABLE load_unit ON COMMIT DROP AS
SELECT id, row_number() OVER (ORDER BY code) - 1 AS ordinal FROM unit;

CREATE TEMPORARY TABLE load_user ON COMMIT DROP AS
SELECT n, 'yuk' || lpad(CAST(n AS text), 4, '0') AS employee_no,
       (ARRAY['Ahmet', 'Ayşe', 'Mehmet', 'Fatma', 'Mustafa', 'Zeynep', 'Ali', 'Elif', 'Hasan',
              'Merve', 'İbrahim', 'Esra', 'Osman'])[1 + n % 13] || ' ' ||
       (ARRAY['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Yıldız', 'Öztürk', 'Aydın', 'Arslan',
              'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan'])[1 + n % 17]
           AS full_name,
       CASE WHEN n <= 90 THEN 'STAFF' WHEN n <= 99 THEN 'MANAGER' WHEN n <= 101 THEN 'SPECIALIST'
            WHEN n <= 104 THEN 'EXECUTIVE' ELSE 'EMPLOYEE' END AS part
FROM generate_series(1, :users - (SELECT count(*) FROM app_user)) AS n;

INSERT INTO app_user (id, employee_no, full_name, email, password_hash, kvkk_consent_at,
                      created_at)
SELECT pg_temp.load_id(now() - interval '2 years', employee_no), employee_no, full_name,
       employee_no || '@yuk-testi.test',
       (SELECT password_hash FROM app_user WHERE employee_no = 'calisan01'), now(),
       now() - interval '2 years'
FROM load_user;

INSERT INTO user_role (user_id, role_id)
SELECT u.id, r.id
FROM load_user l
JOIN app_user u USING (employee_no)
JOIN role r ON r.code = 'EMPLOYEE'
    OR (r.code = 'OHS_SPECIALIST' AND l.part = 'SPECIALIST')
    OR (r.code = 'EXECUTIVE' AND l.part = 'EXECUTIVE');

INSERT INTO unit_member (unit_id, user_id, member_role)
SELECT lu.id, u.id, l.part
FROM load_user l
JOIN app_user u USING (employee_no)
JOIN load_unit lu ON lu.ordinal = (l.n - 1) % (SELECT count(*) FROM load_unit)
WHERE l.part IN ('STAFF', 'MANAGER');

CREATE TEMPORARY TABLE load_person ON COMMIT DROP AS
SELECT id, row_number() OVER (ORDER BY employee_no) - 1 AS ordinal,
       count(*) OVER () AS total
FROM app_user WHERE status = 'ACTIVE';
CREATE TEMPORARY TABLE load_specialist ON COMMIT DROP AS
SELECT u.id, row_number() OVER (ORDER BY u.employee_no) - 1 AS ordinal, count(*) OVER () AS total
FROM app_user u
JOIN user_role ur ON ur.user_id = u.id
JOIN role r ON r.id = ur.role_id AND r.code = 'OHS_SPECIALIST';
CREATE TEMPORARY TABLE load_member ON COMMIT DROP AS
SELECT unit_id, member_role, user_id,
       row_number() OVER (PARTITION BY unit_id, member_role ORDER BY user_id) - 1 AS ordinal,
       count(*) OVER (PARTITION BY unit_id, member_role) AS total
FROM unit_member;

-- Texts of the demo reports, and points inside every outlined location ----------------------

CREATE TEMPORARY TABLE load_text ON COMMIT DROP AS
SELECT category_id, description, row_number() OVER (ORDER BY category_id, description) - 1 AS ordinal,
       count(*) OVER () AS total
FROM (SELECT DISTINCT category_id, description FROM hazard_report WHERE category_id IS NOT NULL) d;

CREATE TEMPORARY TABLE load_place ON COMMIT DROP AS
SELECT l.id, l.site_id, l.area, row_number() OVER (ORDER BY l.code) - 1 AS ordinal,
       count(*) OVER () AS total
FROM location l
WHERE l.area IS NOT NULL AND l.is_active;

CREATE TEMPORARY TABLE load_point ON COMMIT DROP AS
SELECT p.id AS location_id, d.path[1] - 1 AS ordinal, ST_SetSRID(d.geom, 4326) AS position
FROM load_place p
CROSS JOIN LATERAL ST_Dump(ST_GeneratePoints(p.area, 200, 1 + CAST(p.ordinal AS int))) AS d;

ANALYZE load_person, load_specialist, load_member, load_text, load_place, load_point;

-- Reports: the last day mostly waits for review; later 8% were rejected, 4% are duplicates ---

CREATE TEMPORARY TABLE load_report ON COMMIT DROP AS
WITH total AS (SELECT CAST(:reports - (SELECT count(*) FROM hazard_report) AS int) AS n),
     draws AS (
    SELECT g.n, random() AS r_text, random() AS r_place, random() AS r_point, random() AS r_rep,
           random() AS r_type, random() AS r_src, random() AS r_plan, random() AS r_review,
           random() AS r_files, random() AS r_eq,
           now() - interval '10 minutes'
               - interval '365 days' * ((t.n - g.n + random()) / t.n) AS created_at
    FROM total t
    CROSS JOIN LATERAL generate_series(1, t.n) AS g (n))
SELECT pg_temp.load_id(d.created_at, 'report' || d.n) AS id, d.n, d.created_at,
       t.category_id,
       t.description || ' Nokta ' || (1 + d.n * 7 % 480) || ', '
           || (ARRAY['gündüz', 'akşam', 'gece'])[1 + d.n % 3] || ' vardiyasında fark edildi.'
           AS description,
       p.id AS location_id, p.site_id, pt.position,
       CASE WHEN d.r_eq < 0.4 THEN (SELECT e.id FROM equipment e WHERE e.location_id = p.id
                                    ORDER BY e.code LIMIT 1) END AS equipment_id,
       u.id AS reporter_id, s.id AS specialist_id,
       (ARRAY['UNSAFE_CONDITION', 'UNSAFE_CONDITION', 'UNSAFE_ACT', 'NEAR_MISS', 'FAULT'])
           [1 + floor(d.r_type * 5)::int] AS type,
       (ARRAY['WEB', 'IOS', 'ANDROID', 'ANDROID'])[1 + floor(d.r_src * 4)::int] AS source,
       (ARRAY[0, 1, 1, 1, 1, 1, 2, 2, 3, 1])[1 + floor(d.r_files * 10)::int] AS files,
       CASE WHEN d.created_at > now() - interval '1 day' AND d.r_plan < 0.7 THEN 'SUBMITTED'
            WHEN d.created_at > now() - interval '3 days' AND d.r_plan < 0.4 THEN 'UNDER_REVIEW'
            WHEN d.r_plan > 0.92 THEN 'REJECTED'
            WHEN d.r_plan > 0.88 THEN 'DUPLICATE'
            ELSE 'CONVERTED' END AS plan,
       d.created_at + LEAST(pg_temp.minutes(15 + d.r_review * 600),
                            (now() - d.created_at) * 0.4) AS reviewed_at,
       CAST(NULL AS varchar(20)) AS report_no
FROM draws d
JOIN load_text t ON t.ordinal = floor(d.r_text * t.total)
JOIN load_place p ON p.ordinal = floor(d.r_place * p.total)
JOIN load_point pt ON pt.location_id = p.id AND pt.ordinal = floor(d.r_point * 200)
JOIN load_person u ON u.ordinal = floor(d.r_rep * u.total)
JOIN load_specialist s ON s.ordinal = d.n % s.total;

CREATE UNIQUE INDEX ON load_report (id);
ANALYZE load_report;

-- Work orders: old work is closed but for a small rest, the last week is live. All times are
-- squeezed to lie between the opening and now.

CREATE TEMPORARY TABLE load_work ON COMMIT DROP AS
WITH base AS (
    SELECT r.id AS report_id, r.n, r.specialist_id, r.category_id, r.location_id, r.equipment_id,
           cat.name AS category_name, r.description, cat.default_unit_id AS unit_id,
           cat.default_priority AS priority,
           r.reviewed_at + LEAST(pg_temp.minutes(10 + random() * 120),
                                 (now() - r.reviewed_at) * 0.4) AS created_at,
           random() AS r_state, random() AS r1, random() AS r2, random() AS r3, random() AS r_hold
    FROM (SELECT * FROM load_report WHERE plan = 'CONVERTED' ORDER BY n) r
    JOIN category cat ON cat.id = r.category_id),
     timed AS (
    SELECT b.*, sp.id AS sla_policy_id, sp.response_minutes AS resp, sp.resolution_minutes AS res,
           extract(EPOCH FROM now() - b.created_at) / 60 AS elapsed,
           CASE
               WHEN b.created_at < now() - interval '30 days' THEN
                   CASE WHEN b.r_state < 0.95 THEN 'CLOSED' WHEN b.r_state < 0.985 THEN 'CANCELLED'
                        WHEN b.r_state < 0.995 THEN 'ON_HOLD' ELSE 'IN_PROGRESS' END
               WHEN b.created_at < now() - interval '7 days' THEN
                   CASE WHEN b.r_state < 0.75 THEN 'CLOSED' WHEN b.r_state < 0.78 THEN 'CANCELLED'
                        WHEN b.r_state < 0.84 THEN 'RESOLVED' WHEN b.r_state < 0.94 THEN 'IN_PROGRESS'
                        WHEN b.r_state < 0.98 THEN 'ON_HOLD' ELSE 'ASSIGNED' END
               ELSE CASE WHEN b.r_state < 0.25 THEN 'CLOSED' WHEN b.r_state < 0.35 THEN 'OPEN'
                         WHEN b.r_state < 0.55 THEN 'ASSIGNED' WHEN b.r_state < 0.80 THEN 'IN_PROGRESS'
                         WHEN b.r_state < 0.87 THEN 'ON_HOLD' ELSE 'RESOLVED' END
           END AS status
    FROM base b
    JOIN sla_policy sp ON sp.priority = b.priority),
     offsets AS (
    SELECT t.*, 5 + t.r1 * LEAST(t.resp * 0.3, 120) AS o_assign,
           5 + LEAST(t.resp * 0.3, 120) + t.resp * 0.8 * t.r2 AS o_start
    FROM timed t),
     planned AS (
    SELECT o.*, o.o_start + (o.res - o.resp) * (0.05 + 1.05 * o.r3) + 30 AS o_resolve
    FROM offsets o),
     fitted AS (
    SELECT p.*, p.o_resolve + 60 + p.r1 * 1440 AS o_close,
           LEAST(1, 0.95 * p.elapsed / CASE p.status
               WHEN 'OPEN' THEN 1 WHEN 'ASSIGNED' THEN p.o_assign WHEN 'IN_PROGRESS' THEN p.o_start
               WHEN 'RESOLVED' THEN p.o_resolve WHEN 'CLOSED' THEN p.o_resolve + 60 + p.r1 * 1440
               ELSE p.o_resolve END) AS f
    FROM planned p)
SELECT pg_temp.load_id(f.created_at, 'work' || f.n) AS id, f.report_id, f.n, f.specialist_id,
       f.category_id, f.location_id, f.equipment_id, f.sla_policy_id, f.unit_id, f.priority,
       f.status, f.created_at, left(f.category_name || ': ' || f.description, 150) AS title,
       f.description,
       f.created_at + pg_temp.minutes(f.resp) AS response_due_at,
       f.created_at + pg_temp.minutes(f.res) AS resolution_due_at,
       CASE WHEN f.status <> 'OPEN' THEN f.created_at + pg_temp.minutes(f.o_assign * f.f) END
           AS assigned_at,
       CASE WHEN f.status NOT IN ('OPEN', 'ASSIGNED', 'CANCELLED')
                THEN f.created_at + pg_temp.minutes(f.o_start * f.f) END AS started_at,
       CASE WHEN f.status = 'ON_HOLD'
                THEN f.created_at + pg_temp.minutes((f.o_start + (f.o_resolve - f.o_start) * 0.3) * f.f)
           END AS hold_at,
       CASE WHEN f.status IN ('RESOLVED', 'CLOSED')
                THEN f.created_at + pg_temp.minutes(f.o_resolve * f.f) END AS resolved_at,
       CASE WHEN f.status = 'CLOSED' THEN f.created_at + pg_temp.minutes(f.o_close * f.f) END
           AS closed_at,
       CASE WHEN f.status = 'CANCELLED' THEN f.created_at + pg_temp.minutes(f.o_resolve * f.f) END
           AS cancelled_at,
       (ARRAY['MATERIAL', 'APPROVAL', 'CONTRACTOR', 'PRODUCTION_STOP'])
           [1 + floor(f.r_hold * 4)::int] AS hold_reason,
       m.user_id AS manager_id, a.user_id AS assignee_id,
       CAST(NULL AS varchar(20)) AS wo_no
FROM fitted f
JOIN load_member m ON m.unit_id = f.unit_id AND m.member_role = 'MANAGER'
    AND m.ordinal = f.n % m.total
JOIN load_member a ON a.unit_id = f.unit_id AND a.member_role = 'STAFF'
    AND a.ordinal = f.n * 7 % a.total;

CREATE UNIQUE INDEX ON load_work (id);
CREATE INDEX ON load_work (created_at);
CREATE UNIQUE INDEX ON load_work (report_id);
ANALYZE load_work;

-- A duplicate joins the newest work order that was open at its review; without one it was
-- rejected.
CREATE TEMPORARY TABLE load_duplicate ON COMMIT DROP AS
SELECT r.id AS report_id, w.id AS work_order_id
FROM load_report r
CROSS JOIN LATERAL (SELECT id FROM load_work w
                    WHERE w.created_at < r.reviewed_at AND w.status <> 'CANCELLED'
                      AND (w.closed_at IS NULL OR w.closed_at > r.reviewed_at)
                    ORDER BY w.created_at DESC LIMIT 1) w
WHERE r.plan = 'DUPLICATE';

UPDATE load_report r SET plan = 'REJECTED'
WHERE plan = 'DUPLICATE' AND NOT EXISTS (SELECT 1 FROM load_duplicate d WHERE d.report_id = r.id);

-- Display numbers continue the counters of the demo data -------------------------------------

UPDATE load_report r SET report_no = x.no
FROM (SELECT d.id, 'BLD-' || d.year || '-' || lpad(CAST(coalesce(c.last_value, 0)
                 + row_number() OVER (PARTITION BY d.year ORDER BY d.n) AS text), 6, '0') AS no
      FROM (SELECT id, n, CAST(extract(YEAR FROM created_at AT TIME ZONE 'Europe/Istanbul') AS int) AS year
            FROM load_report) d
      LEFT JOIN document_counter c ON c.kind = 'BLD' AND c.year = d.year) x
WHERE x.id = r.id;

UPDATE load_work w SET wo_no = x.no
FROM (SELECT d.id, 'IE-' || d.year || '-' || lpad(CAST(coalesce(c.last_value, 0)
                 + row_number() OVER (PARTITION BY d.year ORDER BY d.n) AS text), 6, '0') AS no
      FROM (SELECT id, n, CAST(extract(YEAR FROM created_at AT TIME ZONE 'Europe/Istanbul') AS int) AS year
            FROM load_work) d
      LEFT JOIN document_counter c ON c.kind = 'IE' AND c.year = d.year) x
WHERE x.id = w.id;

INSERT INTO document_counter (kind, year, last_value)
SELECT kind, CAST(split_part(no, '-', 2) AS smallint), max(CAST(split_part(no, '-', 3) AS int))
FROM (SELECT 'BLD' AS kind, report_no AS no FROM load_report
      UNION ALL SELECT 'IE', wo_no FROM load_work) numbers
GROUP BY 1, 2
ON CONFLICT (kind, year) DO UPDATE
    SET last_value = GREATEST(document_counter.last_value, excluded.last_value);

-- Records ------------------------------------------------------------------------------------

INSERT INTO hazard_report (id, report_no, type, status, description, category_id, equipment_id,
                           site_id, location_id, position, reporter_id, source, client_request_id,
                           reviewed_by, reviewed_at, rejection_reason, created_at, created_by,
                           updated_at, updated_by)
SELECT r.id, r.report_no, r.type,
       CASE WHEN coalesce(w.status, dw.status) = 'CLOSED' THEN 'CLOSED'
            WHEN w.status = 'CANCELLED' THEN 'REJECTED' ELSE r.plan END,
       r.description, r.category_id, r.equipment_id, r.site_id, r.location_id, r.position,
       r.reporter_id, r.source, pg_temp.load_id(r.created_at, 'request' || r.n),
       CASE WHEN r.plan <> 'SUBMITTED' THEN r.specialist_id END,
       CASE WHEN r.plan <> 'SUBMITTED' THEN r.reviewed_at END,
       CASE WHEN r.plan = 'REJECTED' OR w.status = 'CANCELLED'
                THEN 'İSG kapsamında değil; ilgili birime yönlendirildi.' END,
       r.created_at, r.reporter_id,
       coalesce(w.closed_at, w.cancelled_at, dw.closed_at,
                CASE WHEN r.plan <> 'SUBMITTED' THEN r.reviewed_at END, r.created_at),
       r.reporter_id
FROM load_report r
LEFT JOIN load_work w ON w.report_id = r.id
LEFT JOIN load_duplicate d ON d.report_id = r.id
LEFT JOIN load_work dw ON dw.id = d.work_order_id
ORDER BY r.n;

INSERT INTO work_order (id, wo_no, title, description, status, priority, unit_id, assignee_id,
                        category_id, location_id, equipment_id, sla_policy_id, response_due_at,
                        resolution_due_at, interim_measure, resolution_note, started_at,
                        resolved_at, closed_at, closed_by, created_at, created_by, updated_at,
                        updated_by)
SELECT id, wo_no, title, description, status, priority, unit_id,
       CASE WHEN status <> 'OPEN' THEN assignee_id END, category_id, location_id, equipment_id,
       sla_policy_id, response_due_at, resolution_due_at,
       CASE WHEN priority = 'P1' THEN 'Alan şeritle kapatıldı ve uyarı levhası asıldı.' END,
       CASE WHEN resolved_at IS NOT NULL THEN 'Arıza giderildi, alan kontrol edildi.' END,
       started_at, resolved_at, closed_at, CASE WHEN status = 'CLOSED' THEN specialist_id END,
       created_at, specialist_id,
       coalesce(closed_at, cancelled_at, resolved_at, hold_at, started_at, assigned_at, created_at),
       specialist_id
FROM load_work
ORDER BY n;

INSERT INTO work_order_report (work_order_id, report_id, link_type, linked_by, linked_at, unlinked_at)
SELECT id, report_id, 'ORIGIN', specialist_id, created_at, cancelled_at FROM load_work
UNION ALL
SELECT d.work_order_id, r.id, 'DUPLICATE', r.specialist_id, r.reviewed_at, NULL
FROM load_duplicate d JOIN load_report r ON r.id = d.report_id;

INSERT INTO work_order_assignment (work_order_id, unit_id, assignee_id, assigned_by, assigned_at,
                                   ended_at, end_reason)
SELECT id, unit_id, assignee_id, manager_id, assigned_at, coalesce(closed_at, cancelled_at),
       CASE status WHEN 'CLOSED' THEN 'CLOSED' WHEN 'CANCELLED' THEN 'CANCELLED' END
FROM load_work WHERE status <> 'OPEN';

INSERT INTO work_order_hold (work_order_id, reason, started_at, created_by)
SELECT id, hold_reason, hold_at, assignee_id FROM load_work WHERE status = 'ON_HOLD';

-- Photos of the report, and one or two of the finished repair.
INSERT INTO attachment (id, report_id, work_order_id, purpose, status, storage_key, thumbnail_key,
                        mime_type, size_bytes, sha256, uploaded_by, created_at)
SELECT f.id, f.report_id, f.work_order_id, f.purpose, 'LINKED',
       lower(f.purpose) || '/' || f.id, 'thumbnails/' || f.id || '.jpg', 'image/jpeg',
       400000 + abs(hashtext(CAST(f.id AS text))) % 2500000,
       encode(sha256(convert_to(CAST(f.id AS text), 'UTF8')), 'hex'), f.uploaded_by, f.created_at
FROM (SELECT pg_temp.load_id(r.created_at, 'photo' || r.n || '-' || i) AS id, r.id AS report_id,
             CAST(NULL AS uuid) AS work_order_id, 'REPORT' AS purpose,
             r.reporter_id AS uploaded_by, r.created_at
      FROM load_report r CROSS JOIN LATERAL generate_series(1, r.files) AS i
      UNION ALL
      SELECT pg_temp.load_id(w.resolved_at, 'evidence' || w.n || '-' || i), NULL, w.id, 'EVIDENCE',
             w.assignee_id, w.resolved_at
      FROM load_work w CROSS JOIN LATERAL generate_series(1, 1 + w.n % 2) AS i
      WHERE w.resolved_at IS NOT NULL) f;

CREATE TEMPORARY TABLE load_comment ON COMMIT DROP AS
SELECT pg_temp.load_id(started_at, 'comment' || n) AS id, id AS work_order_id, assignee_id,
       started_at AS created_at
FROM load_work WHERE started_at IS NOT NULL AND n % 2 = 0;

INSERT INTO comment (id, work_order_id, author_id, body, created_at)
SELECT id, work_order_id, assignee_id, 'Yerinde kontrol edildi, malzeme hazırlanıyor.', created_at
FROM load_comment;

-- Every threshold that was crossed is on record, so the escalation job announces none again
-- (SlaThreshold).
INSERT INTO sla_event (work_order_id, type, level, due_at, occurred_at)
SELECT w.id, t.type, t.level, t.due_at, t.crossed_at
FROM load_work w
CROSS JOIN LATERAL (VALUES
    ('RESPONSE_WARNING', 1, w.response_due_at,
     w.created_at + (w.response_due_at - w.created_at) * 0.75, w.started_at),
    ('RESPONSE_BREACH', 2, w.response_due_at, w.response_due_at, w.started_at),
    ('RESOLUTION_BREACH', 2, w.resolution_due_at, w.resolution_due_at, w.resolved_at),
    ('RESOLUTION_CRITICAL', 3, w.resolution_due_at,
     w.resolution_due_at + (w.resolution_due_at - w.created_at), w.resolved_at))
    AS t (type, level, due_at, crossed_at, done_at)
WHERE t.crossed_at <= LEAST(coalesce(t.done_at, w.cancelled_at, now()), now());

-- Timelines ----------------------------------------------------------------------------------

INSERT INTO timeline_event (report_id, work_order_id, actor_id, event_type, from_status,
                            to_status, payload, occurred_at)
SELECT * FROM (
    SELECT id AS report_id, CAST(NULL AS uuid) AS work_order_id, reporter_id AS actor_id,
           'REPORT_SUBMIT' AS event_type, CAST(NULL AS text) AS from_status, 'SUBMITTED' AS to_status,
           jsonb_build_object('type', type, 'source', source, 'attachments', CAST(files AS text)) AS payload,
           created_at AS occurred_at
    FROM load_report
    UNION ALL
    SELECT id, NULL, specialist_id, 'REPORT_REVIEW', 'SUBMITTED', 'UNDER_REVIEW', '{}', reviewed_at
    FROM load_report WHERE plan <> 'SUBMITTED'
    UNION ALL
    SELECT id, NULL, specialist_id, 'REPORT_REJECT', 'UNDER_REVIEW', 'REJECTED',
           jsonb_build_object('reason', 'İSG kapsamında değil; ilgili birime yönlendirildi.'), reviewed_at
    FROM load_report WHERE plan = 'REJECTED'
    UNION ALL
    SELECT d.report_id, NULL, r.specialist_id, 'REPORT_LINK', 'UNDER_REVIEW', 'DUPLICATE',
           jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no), r.reviewed_at
    FROM load_duplicate d JOIN load_report r ON r.id = d.report_id JOIN load_work w ON w.id = d.work_order_id
    UNION ALL
    SELECT d.report_id, NULL, w.specialist_id, 'REPORT_CLOSE', 'DUPLICATE', 'CLOSED',
           jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no), w.closed_at
    FROM load_duplicate d JOIN load_work w ON w.id = d.work_order_id WHERE w.status = 'CLOSED'
    UNION ALL
    SELECT w.report_id, NULL, w.specialist_id, e.event_type, e.from_status, e.to_status,
           jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no) || e.payload, e.occurred_at
    FROM load_work w
    CROSS JOIN LATERAL (VALUES
        ('REPORT_CONVERT', 'UNDER_REVIEW', 'CONVERTED', '{}'::jsonb, w.created_at),
        ('REPORT_CLOSE', 'CONVERTED', 'CLOSED', '{}', w.closed_at),
        ('REPORT_RETURN_TO_REVIEW', 'CONVERTED', 'UNDER_REVIEW', '{"reason": "Mükerrer iş."}', w.cancelled_at),
        ('REPORT_REJECT', 'UNDER_REVIEW', 'REJECTED', '{"reason": "Mükerrer iş."}', w.cancelled_at))
        AS e (event_type, from_status, to_status, payload, occurred_at)
    WHERE e.occurred_at IS NOT NULL
    UNION ALL
    SELECT NULL, w.id, e.actor_id, e.event_type, e.from_status, e.to_status, e.payload, e.occurred_at
    FROM load_work w
    CROSS JOIN LATERAL (VALUES
        (w.specialist_id, 'WORK_ORDER_CREATE', NULL, 'OPEN',
         jsonb_build_object('reportId', w.report_id, 'unitId', w.unit_id, 'priority', w.priority,
                            'responseDueAt', w.response_due_at, 'resolutionDueAt', w.resolution_due_at),
         w.created_at),
        (w.manager_id, 'WORK_ORDER_ASSIGN', 'OPEN', 'ASSIGNED',
         jsonb_build_object('assigneeId', w.assignee_id, 'reassigned', 'false'), w.assigned_at),
        (w.assignee_id, 'WORK_ORDER_START', 'ASSIGNED', 'IN_PROGRESS', '{}', w.started_at),
        (w.assignee_id, 'WORK_ORDER_HOLD', 'IN_PROGRESS', 'ON_HOLD',
         jsonb_build_object('holdReason', w.hold_reason), w.hold_at),
        (w.assignee_id, 'WORK_ORDER_RESOLVE', 'IN_PROGRESS', 'RESOLVED',
         '{"resolutionNote": "Arıza giderildi, alan kontrol edildi.", "evidencePhotos": "1"}', w.resolved_at),
        (w.specialist_id, 'WORK_ORDER_VERIFY', 'RESOLVED', 'CLOSED', '{}', w.closed_at),
        (w.specialist_id, 'WORK_ORDER_CANCEL', 'ASSIGNED', 'CANCELLED', '{"reason": "Mükerrer iş."}', w.cancelled_at))
        AS e (actor_id, event_type, from_status, to_status, payload, occurred_at)
    WHERE e.occurred_at IS NOT NULL
    UNION ALL
    SELECT NULL, work_order_id, assignee_id, 'COMMENT', NULL, NULL,
           jsonb_build_object('commentId', id), created_at
    FROM load_comment) e
ORDER BY occurred_at;

-- Notifications: every specialist hears about new reports and finished work, managers about new
-- orders, staff about assignments, reporters about the result. Older ones have been read.
INSERT INTO notification (id, recipient_id, type, title, body, report_id, work_order_id, read_at, created_at)
SELECT pg_temp.load_id(created_at, type || recipient_id || coalesce(report_id, work_order_id)),
       recipient_id, type, title, body, report_id, work_order_id,
       CASE WHEN created_at < now() - interval '2 days' THEN created_at + interval '3 hours' END,
       created_at
FROM (SELECT s.id AS recipient_id, 'REPORT_SUBMITTED' AS type, 'Yeni bildirim ' || r.report_no AS title,
             'Değerlendirmenizi bekleyen yeni bir İSG bildirimi var.' AS body, r.id AS report_id,
             CAST(NULL AS uuid) AS work_order_id, r.created_at
      FROM load_report r CROSS JOIN load_specialist s
      UNION ALL
      SELECT s.id, 'WORK_ORDER_RESOLVED', w.wo_no || ' doğrulama bekliyor',
             'Birim işi tamamladı. Sahada kontrol edip kaydı kapatın.', NULL, w.id, w.resolved_at
      FROM load_work w CROSS JOIN load_specialist s WHERE w.resolved_at IS NOT NULL
      UNION ALL
      SELECT m.user_id, 'WORK_ORDER_CREATED', 'Yeni iş emri ' || w.wo_no,
             'Biriminize ' || w.priority || ' öncelikli bir iş emri açıldı. Lütfen personel atayın.',
             NULL, w.id, w.created_at
      FROM load_work w JOIN load_member m ON m.unit_id = w.unit_id AND m.member_role = 'MANAGER'
      UNION ALL
      SELECT assignee_id, 'WORK_ORDER_ASSIGNED', wo_no || ' size atandı',
             'Size yeni bir iş atandı. Sahaya çıktığınızda işi başlatın.', NULL, id, assigned_at
      FROM load_work WHERE status <> 'OPEN'
      UNION ALL
      SELECT r.reporter_id, 'REPORT_CLOSED', r.report_no || ' kapatıldı',
             'Bildiriminiz üzerine açılan ' || w.wo_no || ' iş emri tamamlandı ve İSG tarafından doğrulandı.',
             r.id, NULL, w.closed_at
      FROM load_report r JOIN load_work w ON w.report_id = r.id WHERE w.status = 'CLOSED'
      UNION ALL
      SELECT reporter_id, 'REPORT_REJECTED', report_no || ' reddedildi',
             'Gerekçe: İSG kapsamında değil; ilgili birime yönlendirildi.', id, NULL, reviewed_at
      FROM load_report WHERE plan = 'REJECTED') n
ORDER BY created_at;
