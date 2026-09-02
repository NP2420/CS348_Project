-- migrate:up

-- Case-insensitive email uniqueness.
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE users (
    user_id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          text        NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
    email         citext      NOT NULL,
    password_hash text         NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT users_email_key UNIQUE (email)
);

CREATE TABLE sessions (
    token_hash  char(64)    PRIMARY KEY,
    user_id     bigint      NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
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
