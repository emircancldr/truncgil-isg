-- The AI module was dropped (implementation plan, MK-11); its only trace in the database is this
-- setting.
DELETE FROM system_setting WHERE key = 'ai.mode';
