-- migrate:up

-- 'America/Indiana/Indianapolis' is a legacy tzdata alias; Intl.supportedValuesOf("timeZone")
-- (what the app's own timezone validator checks against) only returns the canonical
-- 'America/Indianapolis', so every account stuck with the old default fails validation
-- on its very next profile update. Fix the default and repair existing rows.
ALTER TABLE users ALTER COLUMN timezone SET DEFAULT 'America/Indianapolis';

UPDATE users SET timezone = 'America/Indianapolis' WHERE timezone = 'America/Indiana/Indianapolis';

-- migrate:down

ALTER TABLE users ALTER COLUMN timezone SET DEFAULT 'America/Indiana/Indianapolis';
