import pino from "pino";

import { config } from "../config/index.js";


export const logger = pino({
    level: config.logLevel,

    // Redact sensitive information
    redact: {
        paths: [
            "password",
            "passwordHash",
            "*.password",
            "*.passwordHash",
            "req.headers.cookie",
            "req.headers.authorization",
            "sessionToken",
            "*.sessionToken",
        ],
        censor: "[redacted]",
    },

    ...(!config.isProduction && {
        transport: {
            target: "pino-pretty",
            options: {
                colorize: true,
            },
        },
    }),
});
