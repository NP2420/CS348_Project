import { config } from "../config/index.js";
import { logger } from "./logger.js";

export type EmailMessage = {
    to: string;
    subject: string;
    body: string;
};

// Captured in test mode only
const sentEmails = new Map<string, EmailMessage[]>();

export function getSentEmails(to: string): EmailMessage[] {
    return sentEmails.get(to.toLowerCase()) ?? [];
}

export function clearSentEmails(): void {
    sentEmails.clear();
}

// Dev-mode transport: logs instead of sending. Later may be replaced by a
// real provider (Resend/SES/etc.) via a one-function swap. The body often
// carries a live, single-use bearer token (verification/reset link), so it's
// never logged. Failures are logged and swallowed.
export function sendEmail(message: EmailMessage): Promise<void> {
    try {
        if (config.env === "test") {
            const key = message.to.toLowerCase();
            const existing = sentEmails.get(key) ?? [];
            existing.push(message);
            sentEmails.set(key, existing);
        } else if (config.isProduction) {
            logger.warn(
                { to: message.to, subject: message.subject },
                "No email provider configured — message not sent",
            );
        } else {
            logger.info(
                { to: message.to, subject: message.subject, body: message.body },
                "Email (dev mode, not sent)",
            );
        }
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

export async function sendEmailChangeVerificationEmail(
    to: string,
    verifyUrl: string,
): Promise<void> {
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

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    await sendEmail({
        to,
        subject: "Reset your password",
        body: `Click to choose a new password: ${resetUrl}`,
    });
}

// Sent to the old address when an email change is requested, since that's
// the account the rightful owner still controls if this wasn't them.
export async function sendEmailChangeRequestedNotification(
    to: string,
    newEmail: string,
): Promise<void> {
    await sendEmail({
        to,
        subject: "Your email change request",
        body: `A request was made to change this account's email to ${newEmail}. If this wasn't you, secure your account immediately.`,
    });
}
