import { logger } from "./logger.js";

export type EmailMessage = {
    to: string;
    subject: string;
    text: string;
};

export type MailTransport = {
    name: string;
    send: (message: EmailMessage) => Promise<void>;
};

// Only ever chosen outside production (see config). The links in these emails work like
// passwords, which is why the text must never be logged in production.
export const consoleTransport: MailTransport = {
    name: "console",
    send(message) {
        logger.info(
            { to: message.to, subject: message.subject },
            `Email (not sent):\n${message.text}`,
        );
        return Promise.resolve();
    },
};

const sentInMemory: EmailMessage[] = [];

// For tests, which read what would have been sent.
export const memoryTransport: MailTransport = {
    name: "memory",
    send(message) {
        sentInMemory.push(message);
        return Promise.resolve();
    },
};

export function sentEmails(): readonly EmailMessage[] {
    return sentInMemory;
}

export function clearSentEmails(): void {
    sentInMemory.length = 0;
}

const RESEND_URL = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = 10_000;

export function resendTransport(apiKey: string, from: string): MailTransport {
    return {
        name: "resend",
        async send(message) {
            const response = await fetch(RESEND_URL, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from,
                    to: message.to,
                    subject: message.subject,
                    text: message.text,
                }),
                signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
            });

            if (!response.ok) {
                const body = await response.text();
                throw new Error(`Resend responded with ${String(response.status)}: ${body}`);
            }
        },
    };
}
