import express from "express";
import cookieParser from "cookie-parser";

import { pool } from "./db/pool.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { requestId } from "./middleware/request-id.js";
import { globalRateLimiter } from "./middleware/rate-limit.js";
import { authRouter } from "./routes/auth.routes.js";
import { categoriesRouter } from "./routes/categories.routes.js";
import { reportsRouter } from "./routes/reports.routes.js";
import { tasksRouter } from "./routes/tasks.routes.js";

// Build and configure the Express application.
export function createApp() {
    const app = express();

    // Trust one reverse proxy for client IP information.
    app.set("trust proxy", 1);

    // Register request-wide middleware before routes.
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
    app.use("/api/auth", authRouter);
    app.use("/api/categories", categoriesRouter);
    app.use("/api/tasks", tasksRouter);
    app.use("/api/reports", reportsRouter);

    // Handle unmatched routes and application errors last.
    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}
