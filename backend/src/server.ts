import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { closePool } from "./db/pool.js";
import { deleteExpiredAuthTokens } from "./modules/auth/auth-tokens.repository.js";
import { deleteExpiredSessions } from "./modules/auth/sessions.repository.js";
import { deleteAbandonedSignups } from "./modules/auth/users.repository.js";
import { logger } from "./lib/logger.js";
import { mailTransportName } from "./lib/mailer.js";

const app = createApp();

const server = app.listen(config.port, () => {
    logger.info(
        { port: config.port, env: config.env, email: mailTransportName },
        "Server listening",
    );
});

async function cleanUpExpired(): Promise<void> {
    try {
        const sessions = await deleteExpiredSessions();
        const abandonedSignups = await deleteAbandonedSignups();
        const linkTokens = await deleteExpiredAuthTokens();
        logger.info({ sessions, abandonedSignups, linkTokens }, "Removed expired data");
    } catch (error) {
        logger.error({ err: error }, "Expired-data cleanup failed");
    }
}

// Run at startup and every 6 hours; unref() so this timer alone doesn't keep the process alive.
void cleanUpExpired();
const cleanupInterval = setInterval(() => void cleanUpExpired(), 6 * 60 * 60 * 1000).unref();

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
