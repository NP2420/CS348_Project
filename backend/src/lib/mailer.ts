import { logger } from "./logger.js";

export type EmailMessage = {
    to: string;
    subject: string;
    body: string;
};

// Dev-mode transport: logs instead of sending. Later may be replaced by provider (Resend/SES/etc.)
// Failures are logged and swallowed
// registration, login, or a password change.
export function sendEmail(message: EmailMessage): Promise<void> {
    try {
        logger.info(
            { to: message.to, subject: message.subject, body: message.body },
            "Email (dev mode, not sent)",
        );
    } catch (error) {
        logger.error({ err: error, to: message.to }, "Failed to send email");
    }

    return Promise.resolve();
}

export async function sendSignupVerificationEmail(to: string, verifyUrl: string): Promise<void> {
    await sendEmail({
        to,
        subject: "Verify your email",
        body: `Click to verify your email: ${verifyUrl}`,
    });
}

export async function sendEmailChangeVerificationEmail(to: string, verifyUrl: string): Promise<void> {
    await sendEmail({
        to,
        subject: "Confirm your new email address",
        body: `Click to confirm this is your new email address: ${verifyUrl}`,
    });
}

export async function sendPasswordChangedNotification(to: string): Promise<void> {
    await sendEmail({
        to,
        subject: "Your password was changed",
        body: "Your password was just changed. If this wasn't you, secure your account immediately.",
    });
}
