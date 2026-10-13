-- migrate:up

-- Email verification
ALTER TABLE users ADD COLUMN email_verified_at timestamptz;

-- Grandfather in every account that existed before verification was enforced.
UPDATE users SET email_verified_at = now();

-- updated_at bookkeeping
-- Postgres does not auto-update timestamp columns; DEFAULT now() only applies on INSERT.
CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- Email verification tokens (signup verification, and pending email changes)
CREATE TYPE email_verification_purpose AS ENUM ('signup', 'email_change');

CREATE TABLE email_verification_tokens (
    token_hash  text        PRIMARY KEY CHECK (length(token_hash) = 64), -- SHA-256 hex
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose     email_verification_purpose NOT NULL,
    new_email   citext,     -- only set when purpose = 'email_change'
    expires_at  timestamptz NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now(),
    consumed_at timestamptz,

    CONSTRAINT email_verification_tokens_expiry_after_creation CHECK (expires_at > created_at),
    CONSTRAINT email_verification_tokens_new_email_matches_purpose CHECK (
        (purpose = 'email_change' AND new_email IS NOT NULL) OR
        (purpose = 'signup' AND new_email IS NULL)
    )
);

CREATE INDEX email_verification_tokens_user_id_idx
    ON email_verification_tokens (user_id);

CREATE INDEX email_verification_tokens_active_idx
    ON email_verification_tokens (expires_at)
    WHERE consumed_at IS NULL;

-- At most one active (unconsumed) token per user per purpose, enforced by
-- the DB rather than left to application-level "invalidate, then insert" races.
CREATE UNIQUE INDEX email_verification_tokens_active_unique_idx
    ON email_verification_tokens (user_id, purpose)
    WHERE consumed_at IS NULL;

-- migrate:down

DROP TABLE email_verification_tokens;
DROP TYPE email_verification_purpose;

DROP TRIGGER users_set_updated_at ON users;
DROP FUNCTION set_updated_at;

ALTER TABLE users DROP COLUMN email_verified_at;
