-- migrate:up

-- Case-insensitive email uniqueness.
CREATE EXTENSION IF NOT EXISTS citext;

-- Shared trigger function: keeps updated_at current on every UPDATE.
CREATE FUNCTION set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Identity & Auth
CREATE TABLE users (
    id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    email         citext      NOT NULL,
    password_hash text        NOT NULL,
    display_name  text        NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 100),
    timezone      text        NOT NULL DEFAULT 'America/Indiana/Indianapolis',
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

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

-- migrate:down

DROP TABLE sessions;
DROP TABLE users;
DROP FUNCTION set_updated_at();
