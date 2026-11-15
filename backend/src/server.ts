import "dotenv/config";

import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { closePool } from "./db/pool.js";
import { deleteExpiredSessions } from "./modules/auth/sessions.repository.js";
import { logger } from "./lib/logger.js";

const app = createApp();

const server = app.listen(config.port, () => {
    logger.info({ port: config.port, env: config.env }, "Server listening");
});

async function cleanUpSessions(): Promise<void> {
    try {
        const removed = await deleteExpiredSessions();
        logger.info({ removed }, "Removed expired sessions");
    } catch (error) {
        logger.error({ err: error }, "Session cleanup failed");
    }
}

// Run at startup and every 6 hours; don't let the timer keep the process alive.
void cleanUpSessions();
const cleanupInterval = setInterval(() => void cleanUpSessions(), 6 * 60 * 60 * 1000).unref();

let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
    // A second signal (a repeated Ctrl+C, say) must not close the server and pool again.
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;
    clearInterval(cleanupInterval);
    logger.info({ signal }, "Shutting down");

    const forceExit = setTimeout(() => {
        logger.error("Shutdown timed out, forcing exit");
        process.exit(1);
    }, 10000);

    forceExit.unref();

    try {
        // Stop accepting new connections and wait for in-flight requests.
        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });

        await closePool();
        logger.info("Shutdown complete");
        process.exit(0);
    } catch (error) {
        logger.error({ err: error }, "Error during shutdown");
        process.exit(1);
    }
}

process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});

process.on("uncaughtException", (error) => {
    logger.fatal({ err: error }, "Uncaught exception");
    process.exit(1);
});

process.on("unhandledRejection", (reason) => {
    logger.fatal({ err: reason }, "Unhandled rejection");
    process.exit(1);
});
