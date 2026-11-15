import express from "express";
import cookieParser from "cookie-parser";

import { config } from "./config/index.js";
import { pool } from "./db/pool.js";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { requestId } from "./middleware/request-id.middleware.js";
import { requestLogger } from "./middleware/request-logger.middleware.js";
import { globalRateLimiter } from "./middleware/rate-limit.middleware.js";
import { rejectCrossSiteWrites, securityHeaders } from "./middleware/security.middleware.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { categoriesRouter } from "./modules/categories/categories.routes.js";
import { reportsRouter } from "./modules/reports/reports.routes.js";
import { tasksRouter } from "./modules/tasks/tasks.routes.js";

// Build and configure the Express application.
export function createApp() {
    const app = express();

    // Trust X-Forwarded-For only from the configured number of proxies.
    app.set("trust proxy", config.trustProxyHops);
    app.disable("x-powered-by");

    app.use(requestId);
    app.use(requestLogger);
    app.use(securityHeaders);
    app.use(globalRateLimiter);
    app.use(rejectCrossSiteWrites);
    app.use(express.json({ limit: "100kb" }));
    app.use(cookieParser());

    app.get("/api/health", async (_req, res) => {
        await pool.query("SELECT 1");
        res.status(200).json({ status: "ok" });
    });

    app.use("/api/auth", authRouter);
    app.use("/api/categories", categoriesRouter);
    app.use("/api/tasks", tasksRouter);
    app.use("/api/reports", reportsRouter);

    // Keep these last: unmatched routes, then centralized error handling.
    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}
