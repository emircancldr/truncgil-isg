-- System roles and permissions (implementation plan, sections 4.3 and 4.4).
-- Repeatable: Flyway runs it again whenever this file changes. System roles are kept exactly in
-- sync with this list; roles created by administrators are never touched.

INSERT INTO permission (code, description)
VALUES ('report.create', 'Bildirim oluşturma'),
       ('report.read.own', 'Kendi bildirimlerini izleme'),
       ('report.review', 'Bildirim değerlendirme, iş emri açma, öncelik ve termin belirleme'),
       ('workorder.read.own', 'Kendisine atanan iş emirlerini görüntüleme'),
       ('workorder.read.unit', 'Biriminin iş emirlerini görüntüleme'),
       ('workorder.read.all', 'Tüm iş emirlerini görüntüleme'),
       ('workorder.work', 'Atanan iş emrini başlatma, bekletme, tamamlama'),
       ('workorder.assign', 'Birime gelen iş emrini atama, yeniden atama, İSG''ye iade'),
       ('workorder.verify', 'Onarımı doğrulama, geri gönderme, iş emrini iptal etme'),
       ('analytics.read.unit', 'Biriminin dashboard, harita ve raporları'),
       ('analytics.read.all', 'Tüm dashboard, harita ve raporlar'),
       ('admin.users', 'Kullanıcı yönetimi ve toplu içe aktarma'),
       ('admin.roles', 'Rol ve izin yönetimi'),
       ('admin.organization', 'Tesis, alan, birim, kategori ve ekipman yönetimi'),
       ('admin.settings', 'Termin politikaları ve sistem ayarları'),
       ('audit.read', 'Denetim kaydını görüntüleme')
ON CONFLICT (code) DO UPDATE SET description = excluded.description;

INSERT INTO role (code, name, is_system)
VALUES ('EMPLOYEE', 'Çalışan', true),
       ('UNIT_STAFF', 'Birim personeli', true),
       ('UNIT_MANAGER', 'Birim sorumlusu', true),
       ('OHS_SPECIALIST', 'İSG uzmanı', true),
       ('EXECUTIVE', 'Üst yönetim', true),
       ('SYSTEM_ADMIN', 'Sistem yöneticisi', true)
ON CONFLICT (code) DO UPDATE SET name = excluded.name, is_system = true;

CREATE TEMPORARY TABLE seed_role_permission (role_code varchar(50), permission_code varchar(100))
    ON COMMIT DROP;

INSERT INTO seed_role_permission (role_code, permission_code)
SELECT r.code, p.code
FROM (VALUES ('EMPLOYEE'), ('UNIT_STAFF'), ('UNIT_MANAGER'), ('OHS_SPECIALIST'), ('EXECUTIVE'),
             ('SYSTEM_ADMIN')) AS r (code)
         CROSS JOIN (VALUES ('report.create'), ('report.read.own')) AS p (code);

INSERT INTO seed_role_permission (role_code, permission_code)
VALUES ('UNIT_STAFF', 'workorder.read.own'),
       ('UNIT_STAFF', 'workorder.work'),
       ('UNIT_MANAGER', 'workorder.read.unit'),
       ('UNIT_MANAGER', 'workorder.work'),
       ('UNIT_MANAGER', 'workorder.assign'),
       ('UNIT_MANAGER', 'analytics.read.unit'),
       ('OHS_SPECIALIST', 'report.review'),
       ('OHS_SPECIALIST', 'workorder.verify'),
       ('OHS_SPECIALIST', 'workorder.read.all'),
       ('OHS_SPECIALIST', 'analytics.read.all'),
       ('EXECUTIVE', 'workorder.read.all'),
       ('EXECUTIVE', 'analytics.read.all'),
       ('SYSTEM_ADMIN', 'admin.users'),
       ('SYSTEM_ADMIN', 'admin.roles'),
       ('SYSTEM_ADMIN', 'admin.organization'),
       ('SYSTEM_ADMIN', 'admin.settings'),
       ('SYSTEM_ADMIN', 'audit.read');

DELETE
FROM role_permission rp USING role r, permission p
WHERE rp.role_id = r.id
  AND rp.permission_id = p.id
  AND r.is_system
  AND NOT EXISTS (SELECT 1
                  FROM seed_role_permission s
                  WHERE s.role_code = r.code
                    AND s.permission_code = p.code);

INSERT INTO role_permission (role_id, permission_id)
SELECT r.id, p.id
FROM seed_role_permission s
         JOIN role r ON r.code = s.role_code
         JOIN permission p ON p.code = s.permission_code
ON CONFLICT DO NOTHING;
