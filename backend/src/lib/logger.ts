import pino from "pino";

import { config } from "../config/index.js";

// App logger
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
