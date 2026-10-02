-- migrate:up

-- Case-insensitive email uniqueness.
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TYPE oauth_provider AS ENUM ('google', 'microsoft');

-- Identity & Auth
CREATE TABLE users (
    id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    email         citext      NOT NULL,
    password_hash text,       -- NULL when user signs in with Google only
    display_name  text        NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 100),
    timezone      text        NOT NULL DEFAULT 'America/Indiana/Indianapolis',
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE sessions (
    token_hash  text        PRIMARY KEY CHECK (length(token_hash) = 64), -- SHA-256 hex
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at  timestamptz NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    revoked_at  timestamptz,

    CONSTRAINT sessions_expiry_after_creation CHECK (expires_at > created_at)
);

CREATE INDEX sessions_user_id_idx
    ON sessions (user_id);

CREATE INDEX sessions_active_idx
    ON sessions (expires_at)
    WHERE revoked_at IS NULL;

CREATE TABLE connected_accounts (
    id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    provider            oauth_provider NOT NULL,
    provider_account_id text        NOT NULL,
    scopes              text[]      NOT NULL DEFAULT '{}',
    access_token_enc    bytea       NOT NULL, -- AES-256-GCM, key from TOKEN_ENCRYPTION_KEY
    refresh_token_enc   bytea,
    token_expires_at    timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT connected_accounts_user_provider_key UNIQUE (user_id, provider)
);

CREATE TABLE user_settings (
    user_id                   uuid     PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    google_write_calendar_id  text,    -- NULL = creates dedicated calendar
    google_busy_calendar_ids  text[]   NOT NULL DEFAULT '{primary}',
    default_min_chunk_minutes smallint NOT NULL DEFAULT 25 CHECK (default_min_chunk_minutes BETWEEN 5 AND 240),
    agent_max_followups       smallint NOT NULL DEFAULT 2  CHECK (agent_max_followups BETWEEN 0 AND 5)
);

-- migrate:down

DROP TABLE user_settings;
DROP TABLE connected_accounts;
DROP TABLE sessions;
DROP TABLE users;
DROP TYPE oauth_provider;
