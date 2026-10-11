import "dotenv/config";

import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { closePool } from "./db/pool.js";
import { logger } from "./lib/logger.js";

const app = createApp();

// Start HTTP server and begin accepting requests
const server = app.listen(config.port, () => {
    logger.info({ port: config.port, env: config.env }, "Server listening");
});

// Graceful shutdown and release resources
async function shutdown(signal: string): Promise<void> {
    logger.info({ signal }, "Shutting down");

    const forceExit = setTimeout(() => {
        logger.error("Shutdown timed out, forcing exit");
        process.exit(1);
    }, 10000);

    forceExit.unref();

    try {
        // Stop accepting new connections, resolve remaining requests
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

//Handlers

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
