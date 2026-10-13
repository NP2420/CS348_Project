import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import { config } from "./config/index.js";
import { pool } from "./db/pool.js";
import { csrfProtection } from "./middleware/csrf.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { requestId } from "./middleware/request-id.js";
import { globalRateLimiter } from "./middleware/rate-limit.js";
import { authRouter } from "./routes/auth.routes.js";
import { testRouter } from "./routes/test.routes.js";

// Build and configure the Express application.
export function createApp() {
    const app = express();

    app.set("trust proxy", config.trustProxyHops);

    // Register request-wide middleware before routes.
    app.use(helmet());
    app.use(requestId);
    app.use(express.json({ limit: "1mb" }));
    app.use(cookieParser());
    app.use(globalRateLimiter);

    // Verify database connectivity for application health checks.
    app.get("/api/health", async (_req, res) => {
        await pool.query("SELECT 1");
        res.status(200).json({ status: "ok" });
    });

    // Mount application routes.
    app.use("/api/auth", csrfProtection, authRouter);

    // Test-only: lets integration/e2e tests retrieve a verification link
    // without a real inbox. Never reachable outside config.env === "test".
    if (config.env === "test") {
        app.use("/api/test", testRouter);
    }

    // Handle unmatched routes and application errors last.
    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}
