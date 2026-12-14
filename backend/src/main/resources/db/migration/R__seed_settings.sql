-- Default system settings (implementation plan, sections 5.6 and 13.4). Repeatable: Flyway runs
-- it again whenever this file changes. Only missing keys are added; values an administrator
-- changed are never overwritten. Keys and validation rules: settings.domain.SettingDefinition.

INSERT INTO system_setting (key, value)
VALUES ('company.name', '""'::jsonb),
       ('ai.mode', '"OFF"'::jsonb),
       ('notification.push.enabled', 'true'::jsonb),
       ('notification.email.enabled', 'false'::jsonb),
       ('privacy.retention-days', '1825'::jsonb)
ON CONFLICT (key) DO NOTHING;
