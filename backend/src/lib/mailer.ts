import { config } from "../config/index.js";
import { logger } from "./logger.js";
import {
    consoleTransport,
    memoryTransport,
    resendTransport,
    type EmailMessage,
    type MailTransport,
} from "./mail-transports.js";

function chooseTransport(): MailTransport {
    if (config.env === "test") {
        return memoryTransport;
    }

    if (config.email.resendApiKey !== null) {
        return resendTransport(config.email.resendApiKey, config.email.from);
    }

    return consoleTransport;
}

const transport = chooseTransport();

export const mailTransportName = transport.name;

export function sendEmail(message: EmailMessage): void {
    transport.send(message).catch((error: unknown) => {
        logger.error(
            { err: error, subject: message.subject, transport: transport.name },
            "Failed to send email",
        );
    });
}
