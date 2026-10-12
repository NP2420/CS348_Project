-- migrate:up

ALTER TABLE email_verification_tokens
    DROP CONSTRAINT email_verification_tokens_new_email_matches_purpose;

ALTER TABLE email_verification_tokens
    ADD CONSTRAINT email_verification_tokens_new_email_matches_purpose CHECK (
        (purpose = 'email_change' AND new_email IS NOT NULL) OR
        (purpose IN ('signup', 'password_reset') AND new_email IS NULL)
    );

-- migrate:down

ALTER TABLE email_verification_tokens
    DROP CONSTRAINT email_verification_tokens_new_email_matches_purpose;

ALTER TABLE email_verification_tokens
    ADD CONSTRAINT email_verification_tokens_new_email_matches_purpose CHECK (
        (purpose = 'email_change' AND new_email IS NOT NULL) OR
        (purpose = 'signup' AND new_email IS NULL)
    );
