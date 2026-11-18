import { config } from "../config/index.js";
import { logger } from "./logger.js";

export type EmailMessage = {
    to: string;
    subject: string;
    text: string;
};

const sentInTests: EmailMessage[] = [];

export function sentEmails(): readonly EmailMessage[] {
    return sentInTests;
}

export function clearSentEmails(): void {
    sentInTests.length = 0;
}

// Returns a promise although nothing here is async yet, so callers won't change when a real
// provider is added.
export function sendEmail(message: EmailMessage): Promise<void> {
    if (config.env === "test") {
        sentInTests.push(message);
        return Promise.resolve();
    }

    if (config.isProduction) {
        logger.error(
            { subject: message.subject },
            "No email provider is configured; the email was not sent",
        );
        return Promise.resolve();
    }

    // The links in these emails work like passwords, so never log the text outside development.
    logger.info({ to: message.to, subject: message.subject }, `Email (not sent):\n${message.text}`);
    return Promise.resolve();
}
