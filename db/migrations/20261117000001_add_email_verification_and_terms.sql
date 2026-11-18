-- migrate:up

ALTER TABLE users
    ADD COLUMN email_verified_at timestamptz,
    ADD COLUMN terms_version     text,
    ADD COLUMN terms_accepted_at timestamptz,
    ADD CONSTRAINT users_terms_accepted_together
        CHECK ((terms_version IS NULL) = (terms_accepted_at IS NULL));

-- Accounts from before verification existed have been in use, so don't lock them out.
UPDATE users SET email_verified_at = created_at;

CREATE TYPE auth_token_purpose AS ENUM ('verify_email', 'reset_password');

-- Single-use links sent by email. Only a hash is stored, like session tokens, so a database
-- leak doesn't hand out working links.
CREATE TABLE auth_tokens (
    token_hash text               PRIMARY KEY CHECK (length(token_hash) = 64), -- SHA-256 hex
    user_id    uuid               NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    purpose    auth_token_purpose NOT NULL,
    expires_at timestamptz        NOT NULL,
    created_at timestamptz        NOT NULL DEFAULT now(),
    used_at    timestamptz,

    CONSTRAINT auth_tokens_expiry_after_creation CHECK (expires_at > created_at)
);

CREATE INDEX auth_tokens_user_id_purpose_idx
    ON auth_tokens (user_id, purpose);

-- migrate:down

DROP TABLE auth_tokens;
DROP TYPE auth_token_purpose;

ALTER TABLE users
    DROP CONSTRAINT users_terms_accepted_together,
    DROP COLUMN terms_accepted_at,
    DROP COLUMN terms_version,
    DROP COLUMN email_verified_at;
