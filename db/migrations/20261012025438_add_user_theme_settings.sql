-- migrate:up

-- Every user gets a settings row going forward (created at registration);
-- backfill the ones that predate that so this and future settings columns
-- have somewhere to live for every existing account.
INSERT INTO user_settings (user_id)
SELECT id FROM users
WHERE id NOT IN (SELECT user_id FROM user_settings);

ALTER TABLE user_settings
    ADD COLUMN theme_mode       text NOT NULL DEFAULT 'system'
        CHECK (theme_mode IN ('light', 'dark', 'system')),
    ADD COLUMN theme_primary    text
        CHECK (theme_primary ~ '^#[0-9a-fA-F]{6}$'),    -- NULL = app default
    ADD COLUMN theme_accent     text
        CHECK (theme_accent ~ '^#[0-9a-fA-F]{6}$'),     -- NULL = app default
    ADD COLUMN theme_background text
        CHECK (theme_background ~ '^#[0-9a-fA-F]{6}$'); -- NULL = app default

-- migrate:down

ALTER TABLE user_settings
    DROP COLUMN theme_mode,
    DROP COLUMN theme_primary,
    DROP COLUMN theme_accent,
    DROP COLUMN theme_background;
