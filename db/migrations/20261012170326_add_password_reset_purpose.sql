-- migrate:up

ALTER TYPE email_verification_purpose ADD VALUE IF NOT EXISTS 'password_reset';

-- migrate:down

-- Intentionally empty: see the IF NOT EXISTS note above.
