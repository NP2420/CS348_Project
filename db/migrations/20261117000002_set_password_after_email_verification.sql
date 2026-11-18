-- migrate:up

-- Sign-up asks for the email first; the password is chosen from the emailed link. Until then
-- the account has no password, so nobody can sign in to an address they haven't proven.
ALTER TABLE users
    ALTER COLUMN password_hash DROP NOT NULL;

-- A password chosen before the address was proven isn't trusted; those sign-ups finish from a
-- new link like any other.
UPDATE users SET password_hash = NULL WHERE email_verified_at IS NULL;

ALTER TABLE users
    ADD CONSTRAINT users_password_iff_verified
        CHECK ((password_hash IS NULL) = (email_verified_at IS NULL));

-- migrate:down

-- Accounts that never finished sign-up have no password and can't satisfy NOT NULL again.
DELETE FROM users WHERE password_hash IS NULL;

ALTER TABLE users
    DROP CONSTRAINT users_password_iff_verified,
    ALTER COLUMN password_hash SET NOT NULL;
