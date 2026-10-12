export type EmailVerificationPurpose = "signup" | "email_change" | "password_reset";

export type EmailVerificationTokenRecord = {
    tokenHash: string;
    userId: string;
    purpose: EmailVerificationPurpose;
    newEmail: string | null;
    expiresAt: Date;
    createdAt: Date;
    consumedAt: Date | null;
};
